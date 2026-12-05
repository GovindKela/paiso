package com.paiso.controller;

import com.paiso.dto.response.HomeResponse;
import com.paiso.service.HomeService;
import jakarta.validation.constraints.Size;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/home")
public class HomeController {

    private final HomeService homeService;

    public HomeController(HomeService homeService) {
        this.homeService = homeService;
    }

    /** The user is always taken from the verified JWT, never from a request parameter. */
    @GetMapping
    public HomeResponse getHome(@AuthenticationPrincipal Jwt jwt, @RequestParam(required = false) @Size(max = 64) String tz) {
        return homeService.getHome(UUID.fromString(jwt.getSubject()), tz);
    }
}
