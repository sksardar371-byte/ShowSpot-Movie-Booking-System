
package com.cinema;

import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.support.GeneratedKeyHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.*;
import java.math.BigDecimal;
import java.sql.Statement;
import java.util.*;

@Service
public class BookingService {

  public record Result(Map<String,Object> booking, boolean created) {}

  private static final String SELECT = """
    SELECT CONCAT('BK',b.id) bookingId,
      u.id userId,
      u.name userName,
      u.email,
      m.title movie,
      DATE_FORMAT(m.start_time,'%l:%i %p') showTime,
      DATE_FORMAT(m.start_time,'%d %b %Y') showDate,
      m.title posterTitle,
      DATE_FORMAT(b.booking_date,'%d %b %Y, %h:%i %p') bookingDate,
      m.cinema cinema,
      m.hall hall,
      (SELECT GROUP_CONCAT(s.seat_no ORDER BY s.id SEPARATOR ', ')
       FROM booking_seats bs
       JOIN seats s ON s.id=bs.seat_id
       WHERE bs.booking_id=b.id) seats,
      b.ticket_price ticketPrice,
      b.discount,
      b.total_amount totalAmount,
      b.status
    FROM bookings b
    JOIN users u ON u.id=b.user_id
    JOIN movies m ON m.id=b.movie_id
    """;

  private final JdbcTemplate db;
  private final Sms sms;

  public BookingService(JdbcTemplate db, Sms sms) {
    this.db = db;
    this.sms = sms;
  }

  private static class Otp {
    String code, name, email;
    long sentAt;
    int tries;
  }

  private final Map<String,Otp> otps =
      new java.util.concurrent.ConcurrentHashMap<>();

  private final java.security.SecureRandom random =
      new java.security.SecureRandom();

  @org.springframework.beans.factory.annotation.Value("${app.otp.show:false}")
  private boolean showOtp;

  public synchronized Map<String,Object> sendOtp(App.OtpReq r) {

    boolean register = r.name() != null || r.email() != null;

    if (register &&
        (r.name() == null || r.name().isBlank() ||
         r.email() == null || r.email().isBlank())) {
      throw bad("Name and email are required");
    }

    var email = register
        ? r.email().trim().toLowerCase()
        : null;

    boolean exists = db.queryForObject(
        "SELECT COUNT(*) FROM users WHERE phone=?",
        Integer.class,
        r.phone()
    ) > 0;

    if (register &&
        (exists ||
         db.queryForObject(
             "SELECT COUNT(*) FROM users WHERE email=?",
             Integer.class,
             email
         ) > 0)) {
      throw conflict("This mobile number or email is already registered");
    }

    if (!register && !exists) {
      throw notFound("Number not registered. Please register first.");
    }

    var old = otps.get(r.phone());

    if (old != null &&
        System.currentTimeMillis() - old.sentAt < 30_000) {
      throw new ApiException(
          HttpStatus.TOO_MANY_REQUESTS,
          "Wait 30 seconds before asking for a new OTP"
      );
    }

    var o = new Otp();

    if (sms.enabled()) {
      sms.send(r.phone());
    } else {
      o.code = String.valueOf(
          100000 + random.nextInt(900000)
      );
    }

    o.name = register ? r.name().trim() : null;
    o.email = email;
    o.sentAt = System.currentTimeMillis();

    otps.put(r.phone(), o);

    if (o.code == null) {
      return Map.of("message", "OTP sent");
    }

    return showOtp
        ? Map.of("message", "OTP sent", "demoOtp", o.code)
        : Map.of("message", "OTP sent");
  }

  public synchronized Map<String,Object> verify(
      String phone, String code) {

    var o = otps.get(phone);

    if (o == null ||
        System.currentTimeMillis() - o.sentAt > 300_000 ||
        o.tries >= 5) {
      throw new ApiException(
          HttpStatus.UNAUTHORIZED,
          "OTP expired. Request a new one."
      );
    }

    if (!(o.code == null
        ? sms.check(phone, code)
        : o.code.equals(code))) {

      o.tries++;

      throw new ApiException(
          HttpStatus.UNAUTHORIZED,
          "Wrong OTP"
      );
    }

    otps.remove(phone);

    if (o.name != null) {
      try {
        db.update(
            "INSERT INTO users(name,email,phone) VALUES(?,?,?)",
            o.name,
            o.email,
            phone
        );
      } catch (DuplicateKeyException e) {
        throw conflict(
            "This mobile number or email is already registered"
        );
      }
    }

    return db.queryForMap(
        "SELECT id,name,email FROM users WHERE phone=?",
        phone
    );
  }

  public Map<String,Object> profile(long id) {
    return db.queryForMap(
        """
        SELECT id,name,email,phone,
          (SELECT COUNT(*) FROM bookings
           WHERE user_id=users.id) bookings
        FROM users
        WHERE id=?
        """,
        id
    );
  }

  public Map<String,Object> update(
      long id, String name, String email) {

    try {
      db.update(
          "UPDATE users SET name=?, email=? WHERE id=?",
          name,
          email,
          id
      );
    } catch (DuplicateKeyException e) {
      throw conflict("That email is used by another account");
    }

    return profile(id);
  }

  public List<Map<String,Object>> movies() {
    return db.queryForList("""
      SELECT id,title,genre,minutes,age,cinema,hall,
        DATE_FORMAT(start_time,'%Y-%m-%d') day,
        DATE_FORMAT(start_time,'%W %d %b') dayLabel,
        DATE_FORMAT(start_time,'%H:%i') time,
        DATE_FORMAT(start_time,'%l:%i %p') showTime,
        DATE_FORMAT(
          start_time + INTERVAL minutes MINUTE,
          '%l:%i %p'
        ) endTime,
        IF(start_time<=NOW(),'true','false') started,
        (SELECT COUNT(*)
         FROM seats s
         WHERE s.movie_id=movies.id
           AND s.booking_id IS NULL) seatsLeft
      FROM movies
      ORDER BY start_time
      """);
  }

  public List<Map<String,Object>> seats(
      long movieId, boolean onlyAvailable) {

    require(
        "SELECT COUNT(*) FROM movies WHERE id=?",
        movieId,
        "Movie not found"
    );

    return db.queryForList(
        "SELECT seat_no seatNo, " +
        "IF(booking_id IS NULL,'AVAILABLE','BOOKED') status " +
        "FROM seats WHERE movie_id=?" +
        (onlyAvailable ? " AND booking_id IS NULL" : "") +
        " ORDER BY id",
        movieId
    );
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Result book(App.BookingReq r, String key) {

    if (key.isBlank() || key.length() > 64) {
      throw bad("Idempotency-Key must be 1-64 characters");
    }

    var seatNos = r.seats().stream()
        .map(s -> s.trim().toUpperCase())
        .distinct()
        .toList();

    if (seatNos.size() != r.seats().size()) {
      throw bad("Duplicate seats in request");
    }

    // Lock the user row to prevent duplicate submissions.
    if (db.queryForList(
        "SELECT id FROM users WHERE id=? FOR UPDATE",
        r.userId()
    ).isEmpty()) {
      throw notFound("User not found");
    }

    var old = db.queryForList(
        "SELECT id FROM bookings WHERE user_id=? AND idem_key=?",
        Long.class,
        r.userId(),
        key
    );

    if (!old.isEmpty()) {
      return new Result(
          booking(old.get(0)),
          false
      );
    }

    require(
        "SELECT COUNT(*) FROM movies WHERE id=?",
        r.movieId(),
        "Movie not found"
    );

    if (db.queryForObject(
        "SELECT COUNT(*) FROM movies WHERE id=? AND start_time>NOW()",
        Integer.class,
        r.movieId()
    ) == 0) {
      throw conflict("This movie has already started");
    }

    // Lock requested seats.
    var args = new ArrayList<Object>(
        List.of(r.movieId())
    );

    args.addAll(seatNos);

    var rows = db.queryForList(
        "SELECT id,seat_no,booking_id FROM seats " +
        "WHERE movie_id=? AND seat_no IN (" +
        String.join(
            ",",
            Collections.nCopies(seatNos.size(), "?")
        ) +
        ") ORDER BY id FOR UPDATE",
        args.toArray()
    );

    if (rows.size() != seatNos.size()) {
      throw bad("One or more seat numbers do not exist");
    }

    var taken = rows.stream()
        .filter(x -> x.get("booking_id") != null)
        .map(x -> x.get("seat_no").toString())
        .toList();

    if (!taken.isEmpty()) {
      throw conflict(
          "Already booked: " + String.join(", ", taken)
      );
    }

    var price = BigDecimal.valueOf(
        150L * seatNos.size()
    );

    var discount = seatNos.size() >= 4
        ? price.multiply(new BigDecimal("0.15"))
        : BigDecimal.ZERO;

    var keys = new GeneratedKeyHolder();

    db.update(c -> {
      var p = c.prepareStatement(
          "INSERT INTO bookings(" +
          "user_id,movie_id,ticket_price,discount,total_amount,idem_key" +
          ") VALUES(?,?,?,?,?,?)",
          Statement.RETURN_GENERATED_KEYS
      );

      Object[] v = {
          r.userId(),
          r.movieId(),
          price,
          discount,
          price.subtract(discount),
          key
      };

      for (int i = 0; i < v.length; i++) {
        p.setObject(i + 1, v[i]);
      }

      return p;
    }, keys);

    long id = keys.getKey().longValue();

    for (var row : rows) {
      db.update(
          "UPDATE seats SET booking_id=? WHERE id=?",
          id,
          row.get("id")
      );

      db.update(
          "INSERT INTO booking_seats VALUES(?,?)",
          id,
          row.get("id")
      );
    }

    return new Result(
        booking(id),
        true
    );
  }

  public Map<String,Object> booking(long id) {

    var list = db.queryForList(
        SELECT + " WHERE b.id=?",
        id
    );

    if (list.isEmpty()) {
      throw notFound("Booking not found: BK" + id);
    }

    return list.get(0);
  }

  public List<Map<String,Object>> history(long userId) {

    require(
        "SELECT COUNT(*) FROM users WHERE id=?",
        userId,
        "User not found"
    );

    return db.queryForList(
        SELECT + " WHERE b.user_id=? ORDER BY b.id DESC",
        userId
    );
  }

  @Transactional(isolation = Isolation.READ_COMMITTED)
  public Map<String,Object> cancel(long id) {

    var status = db.queryForList(
        "SELECT status FROM bookings WHERE id=? FOR UPDATE",
        String.class,
        id
    );

    if (status.isEmpty()) {
      throw notFound("Booking not found: BK" + id);
    }

    if (status.get(0).equals("CANCELLED")) {
      throw conflict("Booking is already cancelled");
    }

    db.update(
        "UPDATE bookings SET status='CANCELLED' WHERE id=?",
        id
    );

    db.update(
        "UPDATE seats SET booking_id=NULL WHERE booking_id=?",
        id
    );

    return booking(id);
  }

  private void require(
      String sql, long id, String msg) {

    if (db.queryForObject(
        sql,
        Integer.class,
        id
    ) == 0) {
      throw notFound(msg);
    }
  }

  private ApiException bad(String m) {
    return new ApiException(
        HttpStatus.BAD_REQUEST,
        m
    );
  }

  private ApiException notFound(String m) {
    return new ApiException(
        HttpStatus.NOT_FOUND,
        m
    );
  }

  private ApiException conflict(String m) {
    return new ApiException(
        HttpStatus.CONFLICT,
        m
    );
  }
}
