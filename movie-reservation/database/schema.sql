-- Re-running this resets all data
DROP DATABASE IF EXISTS movie_db;
CREATE DATABASE movie_db;
USE movie_db;
CREATE TABLE users(id BIGINT AUTO_INCREMENT PRIMARY KEY, name VARCHAR(60) NOT NULL, email VARCHAR(120) NOT NULL UNIQUE,
 phone VARCHAR(10) NOT NULL UNIQUE);
CREATE TABLE movies(id BIGINT AUTO_INCREMENT PRIMARY KEY, title VARCHAR(100) NOT NULL, start_time DATETIME NOT NULL,
 genre VARCHAR(60), minutes INT NOT NULL, age VARCHAR(4), cinema VARCHAR(40) NOT NULL, hall VARCHAR(20) NOT NULL);
CREATE TABLE bookings(id BIGINT AUTO_INCREMENT PRIMARY KEY, user_id BIGINT NOT NULL, movie_id BIGINT NOT NULL,
 booking_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP, ticket_price DECIMAL(10,2) NOT NULL,
 discount DECIMAL(10,2) NOT NULL, total_amount DECIMAL(10,2) NOT NULL,
 status ENUM('CONFIRMED','CANCELLED') NOT NULL DEFAULT 'CONFIRMED', idem_key VARCHAR(64) NOT NULL,
 UNIQUE(user_id,idem_key), FOREIGN KEY(user_id) REFERENCES users(id), FOREIGN KEY(movie_id) REFERENCES movies(id)) AUTO_INCREMENT=1001;
-- booking_id = current holder (NULL means available)
CREATE TABLE seats(id BIGINT AUTO_INCREMENT PRIMARY KEY, movie_id BIGINT NOT NULL, seat_no VARCHAR(4) NOT NULL,
 booking_id BIGINT NULL, UNIQUE(movie_id,seat_no),
 FOREIGN KEY(movie_id) REFERENCES movies(id), FOREIGN KEY(booking_id) REFERENCES bookings(id));
-- permanent record of seats per booking (kept after cancellation)
CREATE TABLE booking_seats(booking_id BIGINT, seat_id BIGINT, PRIMARY KEY(booking_id,seat_id),
 FOREIGN KEY(booking_id) REFERENCES bookings(id), FOREIGN KEY(seat_id) REFERENCES seats(id));
-- each row is one show of a movie
INSERT INTO movies(title,start_time,genre,minutes,age,cinema,hall) VALUES
 ('Devara', CURDATE()+INTERVAL 1 DAY+INTERVAL 18 HOUR,'Telugu, action, drama',176,'16+','City Mall','Hall 1'),
 ('Devara', CURDATE()+INTERVAL 1 DAY+INTERVAL 21 HOUR,'Telugu, action, drama',176,'16+','City Mall','Hall 1'),
 ('RRR (already started)', NOW()-INTERVAL 1 HOUR,'Telugu, action',182,'16+','City Mall','Hall 2'),
 ('Avengers: Doomsday', CURDATE()+INTERVAL 1 DAY+INTERVAL 19 HOUR,'English, action, superhero',150,'13+','City Mall','Hall 3'),
 ('Dune: Part Three', CURDATE()+INTERVAL 1 DAY+INTERVAL 20 HOUR,'English, sci-fi, adventure',165,'13+','City Mall','Hall 4'),
 ('Jumanji: Open World', CURDATE()+INTERVAL 1 DAY+INTERVAL 17 HOUR,'English, comedy, adventure',125,'13+','City Mall','Hall 5'),
 ('Ramayana: Part One', CURDATE()+INTERVAL 1 DAY+INTERVAL 16 HOUR,'Hindi, mythology, drama',170,'U','City Mall','Hall 6'),
 ('King', CURDATE()+INTERVAL 1 DAY+INTERVAL 22 HOUR,'Hindi, action, thriller',155,'16+','City Mall','Hall 2'),
 ('Jailer 2', CURDATE()+INTERVAL 1 DAY+INTERVAL 21 HOUR,'Tamil, action, comedy',165,'16+','City Mall','Hall 7');
INSERT INTO movies(title,start_time,genre,minutes,age,cinema,hall)
WITH RECURSIVE show_days(offset_days) AS (
 SELECT 1 UNION ALL SELECT offset_days+1 FROM show_days WHERE offset_days<7
), venues(cinema,hall) AS (
 SELECT 'PVR Inorbit Mall','Audi 1' UNION ALL
 SELECT 'AMB Cinemas','Screen 2' UNION ALL
 SELECT 'Asian Cinemas','Screen 1'
), titles(title,genre,minutes,age,show_hour) AS (
 SELECT 'Devara','Telugu, action, drama',176,'16+',18 UNION ALL
 SELECT 'Jumanji: Open World','English, comedy, adventure',125,'13+',17 UNION ALL
 SELECT 'Dune: Part Three','English, sci-fi, adventure',165,'13+',20
)
SELECT t.title,CURDATE()+INTERVAL d.offset_days DAY+INTERVAL t.show_hour HOUR,t.genre,t.minutes,t.age,v.cinema,v.hall
FROM show_days d CROSS JOIN venues v CROSS JOIN titles t;
INSERT INTO movies(title,start_time,genre,minutes,age,cinema,hall)
WITH RECURSIVE show_days(offset_days) AS (
 SELECT 2 UNION ALL SELECT offset_days+1 FROM show_days WHERE offset_days<7
), titles(title,genre,minutes,age,show_hour) AS (
 SELECT 'Devara','Telugu, action, drama',176,'16+',18 UNION ALL
 SELECT 'Jumanji: Open World','English, comedy, adventure',125,'13+',17 UNION ALL
 SELECT 'Dune: Part Three','English, sci-fi, adventure',165,'13+',20
)
SELECT t.title,CURDATE()+INTERVAL d.offset_days DAY+INTERVAL t.show_hour HOUR,t.genre,t.minutes,t.age,'City Mall','Hall 1'
FROM show_days d CROSS JOIN titles t;
INSERT INTO seats(movie_id,seat_no)
 WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i+1 FROM n WHERE i<5)
 SELECT m.id, CONCAT(r.l,n.i) FROM movies m CROSS JOIN (SELECT 'A' l UNION SELECT 'B' UNION SELECT 'C' UNION SELECT 'D') r CROSS JOIN n ORDER BY m.id,r.l,n.i;
