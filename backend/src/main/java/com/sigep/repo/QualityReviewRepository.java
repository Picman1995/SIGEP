package com.sigep.repo;

import com.sigep.domain.QualityReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface QualityReviewRepository extends JpaRepository<QualityReview, Long> {
    List<QualityReview> findAllByOrderByCreatedAtDesc();
}
