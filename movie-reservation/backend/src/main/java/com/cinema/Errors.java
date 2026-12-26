package com.cinema;

import org.springframework.dao.PessimisticLockingFailureException;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import java.util.Map;

@RestControllerAdvice
class Errors {
  private ResponseEntity<Map<String,Object>> out(HttpStatus s, String m) {
    return ResponseEntity.status(s).body(Map.of("status", s.value(), "message", m));
  }
  @ExceptionHandler(ApiException.class) ResponseEntity<?> api(ApiException e) { return out(e.status, e.getMessage()); }
  @ExceptionHandler(MethodArgumentNotValidException.class) ResponseEntity<?> invalid(MethodArgumentNotValidException e) {
    var f = e.getBindingResult().getFieldErrors().get(0);
    return out(HttpStatus.BAD_REQUEST, f.getField() + ": " + f.getDefaultMessage());
  }
  @ExceptionHandler({HttpMessageNotReadableException.class, MissingRequestHeaderException.class, MethodArgumentTypeMismatchException.class})
  ResponseEntity<?> malformed(Exception e) { return out(HttpStatus.BAD_REQUEST, "Malformed request or missing header"); }
  @ExceptionHandler(PessimisticLockingFailureException.class) ResponseEntity<?> lock(Exception e) {
    return out(HttpStatus.CONFLICT, "Seats are being booked by someone else. Try again.");
  }
}
