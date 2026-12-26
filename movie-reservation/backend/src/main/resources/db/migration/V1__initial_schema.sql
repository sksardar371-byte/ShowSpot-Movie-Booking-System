CREATE TABLE users (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(60) NOT NULL,
  email VARCHAR(120) NOT NULL UNIQUE,
  phone VARCHAR(10) NOT NULL UNIQUE
);

CREATE TABLE movies (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  title VARCHAR(100) NOT NULL,
  start_time DATETIME NOT NULL,
  genre VARCHAR(60),
  minutes INT NOT NULL,
  age VARCHAR(4),
  cinema VARCHAR(40) NOT NULL,
  hall VARCHAR(20) NOT NULL
);

CREATE TABLE bookings (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  user_id BIGINT NOT NULL,
  movie_id BIGINT NOT NULL,
  booking_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  ticket_price DECIMAL(10,2) NOT NULL,
  discount DECIMAL(10,2) NOT NULL,
  total_amount DECIMAL(10,2) NOT NULL,
  status ENUM('CONFIRMED','CANCELLED') NOT NULL DEFAULT 'CONFIRMED',
  idem_key VARCHAR(64) NOT NULL,
  UNIQUE(user_id, idem_key),
  FOREIGN KEY(user_id) REFERENCES users(id),
  FOREIGN KEY(movie_id) REFERENCES movies(id)
) AUTO_INCREMENT=1001;

CREATE TABLE seats (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  movie_id BIGINT NOT NULL,
  seat_no VARCHAR(4) NOT NULL,
  booking_id BIGINT NULL,
  UNIQUE(movie_id, seat_no),
  FOREIGN KEY(movie_id) REFERENCES movies(id),
  FOREIGN KEY(booking_id) REFERENCES bookings(id)
);

CREATE TABLE booking_seats (
  booking_id BIGINT NOT NULL,
  seat_id BIGINT NOT NULL,
  PRIMARY KEY(booking_id, seat_id),
  FOREIGN KEY(booking_id) REFERENCES bookings(id),
  FOREIGN KEY(seat_id) REFERENCES seats(id)
);

INSERT INTO movies(title,start_time,genre,minutes,age,cinema,hall) VALUES
  ('Devara', CURDATE()+INTERVAL 1 DAY+INTERVAL 18 HOUR, 'Telugu, action, drama', 176, '16+', 'City Mall', 'Hall 1'),
  ('Devara', CURDATE()+INTERVAL 1 DAY+INTERVAL 21 HOUR, 'Telugu, action, drama', 176, '16+', 'City Mall', 'Hall 1'),
  ('RRR (already started)', NOW()-INTERVAL 1 HOUR, 'Telugu, action', 182, '16+', 'City Mall', 'Hall 2'),
  ('Avengers: Doomsday', CURDATE()+INTERVAL 1 DAY+INTERVAL 19 HOUR, 'English, action, superhero', 150, '13+', 'City Mall', 'Hall 3'),
  ('Dune: Part Three', CURDATE()+INTERVAL 1 DAY+INTERVAL 20 HOUR, 'English, sci-fi, adventure', 165, '13+', 'City Mall', 'Hall 4'),
  ('Jumanji: Open World', CURDATE()+INTERVAL 1 DAY+INTERVAL 17 HOUR, 'English, comedy, adventure', 125, '13+', 'City Mall', 'Hall 5'),
  ('Ramayana: Part One', CURDATE()+INTERVAL 1 DAY+INTERVAL 16 HOUR, 'Hindi, mythology, drama', 170, 'U', 'City Mall', 'Hall 6'),
  ('King', CURDATE()+INTERVAL 1 DAY+INTERVAL 22 HOUR, 'Hindi, action, thriller', 155, '16+', 'City Mall', 'Hall 2'),
  ('Jailer 2', CURDATE()+INTERVAL 1 DAY+INTERVAL 21 HOUR, 'Tamil, action, comedy', 165, '16+', 'City Mall', 'Hall 7');

INSERT INTO seats(movie_id, seat_no)
SELECT m.id, CONCAT(r.row_name, n.seat_no)
FROM movies m
CROSS JOIN (
  SELECT 'A' AS row_name UNION ALL SELECT 'B' UNION ALL SELECT 'C' UNION ALL SELECT 'D'
) r
CROSS JOIN (
  SELECT 1 AS seat_no UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4 UNION ALL SELECT 5
) n;
