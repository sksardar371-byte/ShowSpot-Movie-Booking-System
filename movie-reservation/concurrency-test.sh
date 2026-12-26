#!/bin/sh
# Two users request seat B5 at once: expect one 201 and one 409. Run on a freshly loaded schema.sql.
J='Content-Type: application/json'
for u in 1 2; do
  otp=$(curl -s -X POST localhost:8080/api/auth/otp -H "$J" -d "{\"name\":\"U$u\",\"email\":\"u$u@test.com\",\"phone\":\"900000000$u\"}" | sed 's/.*"demoOtp":"\([0-9]*\)".*/\1/')
  curl -s -c jar$u -X POST localhost:8080/api/auth/verify -H "$J" -d "{\"phone\":\"900000000$u\",\"otp\":\"$otp\"}"; echo
done
# change the userIds if the ids printed above differ
for u in 1 2; do
  curl -s -b jar$u -w " HTTP %{http_code}\n" -X POST localhost:8080/api/bookings -H "$J" -H "Idempotency-Key: race-$u" -d "{\"userId\":$u,\"movieId\":1,\"seats\":[\"B5\"]}" &
done
wait
rm -f jar1 jar2
