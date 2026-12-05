package com.paiso.mapper;

import com.paiso.dto.response.UserResponse;
import com.paiso.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {

    public UserResponse toResponse(User user) {
        Long photoVersion = user.getPhotoUpdatedAt() == null ? null : user.getPhotoUpdatedAt().toEpochMilli();
        return new UserResponse(user.getId(), user.getFullName(), user.getPhone(), user.getEmail(), photoVersion, user.getAgeGroup());
    }
}
