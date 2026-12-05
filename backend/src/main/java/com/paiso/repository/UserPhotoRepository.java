package com.paiso.repository;

import com.paiso.entity.UserPhoto;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface UserPhotoRepository extends JpaRepository<UserPhoto, UUID> {
}
