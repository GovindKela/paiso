package com.paiso.repository;

import com.paiso.entity.User;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;

import java.util.Optional;
import java.util.UUID;

public interface UserRepository extends JpaRepository<User, UUID> {

    /** Row-locks the user so concurrent login attempts can't lose failed-attempt increments. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<User> findForUpdateByPhone(String phone);

    boolean existsByPhone(String phone);

    boolean existsByEmail(String email);

    boolean existsByEmailAndIdNot(String email, UUID id);
}
