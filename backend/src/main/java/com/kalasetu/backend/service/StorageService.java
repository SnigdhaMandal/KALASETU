package com.kalasetu.backend.service;

import org.springframework.web.multipart.MultipartFile;

public interface StorageService {
    String storeImage(MultipartFile file);
}
