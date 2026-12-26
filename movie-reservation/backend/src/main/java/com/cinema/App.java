package com.cinema;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@SpringBootApplication
@RestController
@RequestMapping("/api")
public class App {
  public record OtpReq(@NotNull @Pattern(regexp="[6-9]\\d{9}", message="enter a 10 digit mobile number") String phone,
      @Size(max=60) String name, @Email @Size(max=120) String email) {}
  public record VerifyReq(@NotBlank String phone, @NotNull @Pattern(regexp="\\d{6}", message="enter the 6 digit OTP") String otp) {}
  public record BookingReq(@NotNull Long userId, @NotNull Long movieId,
      @NotEmpty @Size(max=6, message="maximum 6 seats per booking") List<@NotBlank String> seats) {}

  private final BookingService service;
  public App(BookingService service) { this.service = service; }
  public static void main(String[] args) { SpringApplication.run(App.class, args); }

  @PostMapping("/auth/otp") Map<String,Object> otp(@Valid @RequestBody OtpReq r) { return service.sendOtp(r); }
  @PostMapping("/auth/verify")
  Map<String,Object> verify(@Valid @RequestBody VerifyReq r, HttpServletRequest req) { return signIn(req, service.verify(r.phone(), r.otp())); }
  public record ProfileReq(@NotBlank @Size(max=60) String name, @NotBlank @Email @Size(max=120) String email) {}
  @GetMapping("/me") Map<String,Object> profile(HttpServletRequest req) { return service.profile(me(req)); }
  @PutMapping("/me") Map<String,Object> update(@Valid @RequestBody ProfileReq r, HttpServletRequest req) {
    return service.update(me(req), r.name().trim(), r.email().trim().toLowerCase());
  }
  @PostMapping("/auth/logout") void logout(HttpServletRequest req) { var s = req.getSession(false); if (s != null) s.invalidate(); }

  private Map<String,Object> signIn(HttpServletRequest req, Map<String,Object> user) {
    req.getSession(); req.changeSessionId();
    req.getSession().setAttribute("userId", ((Number) user.get("id")).longValue());
    return user;
  }
  private long me(HttpServletRequest req) {
    var s = req.getSession(false);
    if (s == null || s.getAttribute("userId") == null) throw new ApiException(HttpStatus.UNAUTHORIZED, "Please sign in");
    return (Long) s.getAttribute("userId");
  }
  private void own(HttpServletRequest req, long userId) {
    if (me(req) != userId) throw new ApiException(HttpStatus.FORBIDDEN, "You cannot access another user's bookings");
  }
  private Map<String,Object> mine(HttpServletRequest req, String id) {
    me(req);
    var b = service.booking(parse(id));
    own(req, ((Number) b.get("userId")).longValue());
    return b;
  }
  @GetMapping("/movies") List<Map<String,Object>> movies() { return service.movies(); }
  @GetMapping("/movies/{id}/seats") List<Map<String,Object>> seats(@PathVariable long id) { return service.seats(id, false); }
  @GetMapping("/movies/{id}/seats/available") List<Map<String,Object>> available(@PathVariable long id) { return service.seats(id, true); }

  @PostMapping("/bookings")
  ResponseEntity<Map<String,Object>> book(@RequestHeader("Idempotency-Key") String key, @Valid @RequestBody BookingReq r, HttpServletRequest req) {
    own(req, r.userId());
    var result = service.book(r, key);
    return ResponseEntity.status(result.created() ? HttpStatus.CREATED : HttpStatus.OK).body(result.booking());
  }
  @GetMapping("/bookings/{id}") Map<String,Object> booking(@PathVariable String id, HttpServletRequest req) { return mine(req, id); }
  @PatchMapping("/bookings/{id}/cancel") Map<String,Object> cancel(@PathVariable String id, HttpServletRequest req) { mine(req, id); return service.cancel(parse(id)); }
  @GetMapping("/users/{id}/bookings") List<Map<String,Object>> history(@PathVariable long id, HttpServletRequest req) { own(req, id); return service.history(id); }

  private long parse(String id) {
    if (!id.matches("(?i)(BK)?\\d{1,15}")) throw new ApiException(HttpStatus.BAD_REQUEST, "Invalid booking ID: " + id);
    return Long.parseLong(id.replaceAll("\\D", ""));
  }
}
