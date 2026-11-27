package com.kalasetu.backend.config;

import com.kalasetu.backend.entity.Category;
import com.kalasetu.backend.repository.CategoryRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;

@Component
public class DataInitializer implements CommandLineRunner {

    private final CategoryRepository categoryRepository;

    public DataInitializer(CategoryRepository categoryRepository) {
        this.categoryRepository = categoryRepository;
    }

    @Override
    public void run(String... args) {
        List<Category> defaults = List.of(
                new Category("Paintings", "Original canvas, miniature, watercolor, and oil artworks"),
                new Category("Pottery & Ceramics", "Hand-thrown stoneware, terracotta, and glazed ceramics"),
                new Category("Textiles & Weaving", "Handloom weaves, block prints, and embroidered tapestries"),
                new Category("Woodcraft & Sculpture", "Hand-carved wooden pieces, bronze, and stone sculptures"),
                new Category("Folk & Tribal Art", "Madhubani, Warli, Pattachitra, and regional heritage art"),
                new Category("Jewelry & Collectibles", "Artisan metalwork, silver, and heirloom collectibles")
        );

        for (Category category : defaults) {
            if (!categoryRepository.existsByNameIgnoreCase(category.getName())) {
                categoryRepository.save(category);
            }
        }
    }
}
