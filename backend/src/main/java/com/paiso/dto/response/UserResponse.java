package com.paiso.dto.response;

import com.paiso.entity.enums.AgeGroup;

import java.util.UUID;

/**
 * {@code photoVersion} is null without a photo and changes whenever the photo does (cache busting).
 * {@code ageGroup} null means sign-up questions aren't finished: the client sends the user there first.
 */
public record UserResponse(UUID id, String fullName, String phone, String email, Long photoVersion, AgeGroup ageGroup) {
}
