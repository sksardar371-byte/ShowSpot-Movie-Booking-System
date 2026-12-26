package com.cinema;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import java.net.URI;
import java.net.URLEncoder;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

/** Real SMS OTP through Twilio Verify. Used only when all three environment variables are set. */
@Component
public class Sms {
  private final String sid = System.getenv("TWILIO_ACCOUNT_SID"), token = System.getenv("TWILIO_AUTH_TOKEN"),
      service = System.getenv("TWILIO_VERIFY_SID");

  boolean enabled() { return sid != null && token != null && service != null; }
  void send(String phone) {
    if (post("Verifications", "Channel=sms&To=", phone, "") != 201)
      throw new ApiException(HttpStatus.BAD_GATEWAY, "SMS could not be sent. Check the Twilio console.");
  }
  boolean check(String phone, String code) { return post("VerificationCheck", "To=", phone, "&Code=" + code) == 1; }

  private int post(String path, String before, String phone, String after) {
    try {
      var req = HttpRequest.newBuilder(URI.create("https://verify.twilio.com/v2/Services/" + service + "/" + path))
          .header("Authorization", "Basic " + Base64.getEncoder().encodeToString((sid + ":" + token).getBytes()))
          .header("Content-Type", "application/x-www-form-urlencoded")
          .POST(HttpRequest.BodyPublishers.ofString(before + URLEncoder.encode("+91" + phone, StandardCharsets.UTF_8) + after)).build();
      var res = HttpClient.newHttpClient().send(req, HttpResponse.BodyHandlers.ofString());
      if (path.equals("Verifications")) return res.statusCode();
      return "approved".equals(new ObjectMapper().readTree(res.body()).path("status").asText()) ? 1 : 0;
    } catch (Exception e) {
      throw new ApiException(HttpStatus.BAD_GATEWAY, "SMS service is not reachable");
    }
  }
}
