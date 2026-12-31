
/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_UNIQUE_CHECKS=@@UNIQUE_CHECKS, UNIQUE_CHECKS=0 */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

CREATE DATABASE /*!32312 IF NOT EXISTS*/ `alqasim_academy` /*!40100 DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci */;

USE `alqasim_academy`;
DROP TABLE IF EXISTS `admins`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `admins` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `username` varchar(64) NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `admins_username_unique` (`username`),
  UNIQUE KEY `admins_email_unique` (`email`),
  KEY `admins_is_active_index` (`is_active`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `certificates`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `certificates` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `enrollment_id` bigint(20) unsigned NOT NULL,
  `certificate_number` varchar(40) NOT NULL,
  `issued_at` date NOT NULL,
  `snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`snapshot`)),
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `certificates_enrollment_id_unique` (`enrollment_id`),
  UNIQUE KEY `certificates_certificate_number_unique` (`certificate_number`),
  CONSTRAINT `certificates_enrollment_id_foreign` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `courses`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `courses` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `slug` varchar(255) NOT NULL,
  `description` text NOT NULL,
  `duration` varchar(255) DEFAULT NULL,
  `schedule` varchar(255) DEFAULT NULL,
  `fee` decimal(20,2) DEFAULT NULL,
  `billing_basis` varchar(20) NOT NULL DEFAULT 'package',
  `fee_note` varchar(255) DEFAULT NULL,
  `admission_fee` decimal(20,2) NOT NULL DEFAULT 0.00,
  `seats` int(10) unsigned DEFAULT NULL,
  `mode` varchar(20) NOT NULL DEFAULT 'physical',
  `start_date` date DEFAULT NULL,
  `image` varchar(255) DEFAULT NULL,
  `is_active` tinyint(1) NOT NULL DEFAULT 1,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `courses_slug_unique` (`slug`),
  KEY `courses_is_active_index` (`is_active`)
) ENGINE=InnoDB AUTO_INCREMENT=9 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `enrollments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `enrollments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `reference` varchar(32) NOT NULL,
  `student_id` bigint(20) unsigned NOT NULL,
  `course_id` bigint(20) unsigned NOT NULL,
  `preferred_schedule` varchar(255) DEFAULT NULL,
  `start_date` date DEFAULT NULL,
  `tuition_rate` decimal(20,2) DEFAULT NULL,
  `admission_rate` decimal(20,2) NOT NULL DEFAULT 0.00,
  `course_discount` decimal(20,2) NOT NULL DEFAULT 0.00,
  `status` varchar(20) NOT NULL DEFAULT 'pending',
  `source` varchar(10) NOT NULL DEFAULT 'web',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `enrollments_reference_unique` (`reference`),
  KEY `enrollments_student_id_foreign` (`student_id`),
  KEY `enrollments_course_id_status_index` (`course_id`,`status`),
  KEY `enrollments_status_index` (`status`),
  CONSTRAINT `enrollments_course_id_foreign` FOREIGN KEY (`course_id`) REFERENCES `courses` (`id`),
  CONSTRAINT `enrollments_student_id_foreign` FOREIGN KEY (`student_id`) REFERENCES `students` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `fees`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `fees` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `enrollment_id` bigint(20) unsigned NOT NULL,
  `billing_period` varchar(40) NOT NULL,
  `course_name` varchar(255) NOT NULL,
  `tuition_amount` decimal(20,2) NOT NULL,
  `admission_amount` decimal(20,2) NOT NULL DEFAULT 0.00,
  `discount` decimal(20,2) NOT NULL DEFAULT 0.00,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `fees_enrollment_id_billing_period_unique` (`enrollment_id`,`billing_period`),
  CONSTRAINT `fees_enrollment_id_foreign` FOREIGN KEY (`enrollment_id`) REFERENCES `enrollments` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `migrations`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `migrations` (
  `id` int(10) unsigned NOT NULL AUTO_INCREMENT,
  `migration` varchar(255) NOT NULL,
  `batch` int(11) NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB AUTO_INCREMENT=2 DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `payments`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `payments` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `fee_id` bigint(20) unsigned NOT NULL,
  `admin_id` bigint(20) unsigned DEFAULT NULL,
  `receipt_number` varchar(40) NOT NULL,
  `request_key` varchar(64) NOT NULL,
  `amount` decimal(20,2) NOT NULL,
  `payment_date` date NOT NULL,
  `method` varchar(30) NOT NULL DEFAULT 'cash',
  `receipt_snapshot` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin NOT NULL CHECK (json_valid(`receipt_snapshot`)),
  `voided_at` timestamp NULL DEFAULT NULL,
  `void_reason` varchar(255) DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `payments_receipt_number_unique` (`receipt_number`),
  UNIQUE KEY `payments_request_key_unique` (`request_key`),
  KEY `payments_fee_id_foreign` (`fee_id`),
  KEY `payments_admin_id_foreign` (`admin_id`),
  KEY `payments_payment_date_index` (`payment_date`),
  KEY `payments_voided_at_index` (`voided_at`),
  CONSTRAINT `payments_admin_id_foreign` FOREIGN KEY (`admin_id`) REFERENCES `admins` (`id`),
  CONSTRAINT `payments_fee_id_foreign` FOREIGN KEY (`fee_id`) REFERENCES `fees` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `personal_access_tokens`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `personal_access_tokens` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `tokenable_type` varchar(255) NOT NULL,
  `tokenable_id` bigint(20) unsigned NOT NULL,
  `name` text NOT NULL,
  `token` varchar(64) NOT NULL,
  `abilities` text DEFAULT NULL,
  `last_used_at` timestamp NULL DEFAULT NULL,
  `expires_at` timestamp NULL DEFAULT NULL,
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `personal_access_tokens_token_unique` (`token`),
  KEY `personal_access_tokens_tokenable_type_tokenable_id_index` (`tokenable_type`,`tokenable_id`),
  KEY `personal_access_tokens_expires_at_index` (`expires_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
DROP TABLE IF EXISTS `students`;
/*!40101 SET @saved_cs_client     = @@character_set_client */;
/*!40101 SET character_set_client = utf8 */;
CREATE TABLE `students` (
  `id` bigint(20) unsigned NOT NULL AUTO_INCREMENT,
  `full_name` varchar(255) NOT NULL,
  `father_name` varchar(255) DEFAULT NULL,
  `gender` varchar(10) DEFAULT NULL,
  `photo` mediumtext DEFAULT NULL,
  `phone` varchar(30) NOT NULL,
  `email` varchar(255) DEFAULT NULL,
  `city` varchar(255) DEFAULT NULL,
  `address` text DEFAULT NULL,
  `status` varchar(20) NOT NULL DEFAULT 'active',
  `created_at` timestamp NULL DEFAULT NULL,
  `updated_at` timestamp NULL DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `students_phone_index` (`phone`),
  KEY `students_status_index` (`status`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
/*!40101 SET character_set_client = @saved_cs_client */;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40014 SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- MariaDB dump 10.19  Distrib 10.4.32-MariaDB, for Win64 (AMD64)
--
-- Host: localhost    Database: alqasim_academy
-- ------------------------------------------------------
-- Server version	10.4.32-MariaDB

/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;
/*!40103 SET @OLD_TIME_ZONE=@@TIME_ZONE */;
/*!40103 SET TIME_ZONE='+00:00' */;
/*!40014 SET @OLD_FOREIGN_KEY_CHECKS=@@FOREIGN_KEY_CHECKS, FOREIGN_KEY_CHECKS=0 */;
/*!40101 SET @OLD_SQL_MODE=@@SQL_MODE, SQL_MODE='NO_AUTO_VALUE_ON_ZERO' */;
/*!40111 SET @OLD_SQL_NOTES=@@SQL_NOTES, SQL_NOTES=0 */;

--
-- Dumping data for table `courses`
--

LOCK TABLES `courses` WRITE;
/*!40000 ALTER TABLE `courses` DISABLE KEYS */;
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (1,'PRACTICAL SAFETY TRAINING COURSE','practical-safety-training-course','Internationally recognized Safety Courses – NEBOSH, IOSH, OSHA, Fire Safety, First Aid, Risk Assessment, and HSE Diploma.','45 Days',NULL,12000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:30','2026-12-30 16:20:30');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (2,'Diploma in Information Technology (DIT)','diploma-in-information-technology-dit','Complete IT skills for career success: MS Office, Graphics, Networking, Database Management, and Web Development.','12 Months',NULL,18000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:30','2026-12-30 16:20:30');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (3,'Professional Computer Skills Course','professional-computer-skills-course','Typing mastery, MS Word formatting, Excel formulas, PowerPoint slides, Internet & Email usage, and modern office tools.','3 Months',NULL,8000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:30','2026-12-30 16:20:30');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (4,'Graphic Designing','graphic-designing','Turn creativity into professional designs with modern graphic design software and branding principles.','3 Months',NULL,20000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:30','2026-12-30 16:20:30');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (5,'Web Designing & Development','web-designing-and-development','Design and develop modern, responsive, professional websites with latest front-end and back-end web technologies.','3 Months',NULL,30000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:30','2026-12-30 16:20:30');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (6,'English Speaking Proficiency Course','english-speaking-proficiency-course','Advanced Grammar, Public Speaking, Business & Interview English, and IELTS exam preparation.','3 Months',NULL,15000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:30','2026-12-30 16:20:30');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (7,'Global Rigger Training Course','global-rigger-training-course','Master rigging standards, sling loading, heavy crane protocols, and international safety certifications for Gulf jobs.','35 Days',NULL,20000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:31','2026-12-30 16:20:31');
INSERT INTO `courses` (`id`, `name`, `slug`, `description`, `duration`, `schedule`, `fee`, `billing_basis`, `fee_note`, `admission_fee`, `seats`, `mode`, `start_date`, `image`, `is_active`, `created_at`, `updated_at`) VALUES (8,'CIT 2.0 International','cit-2-0-international','Internationally registered Certificate in Information Technology covering computing fundamentals, AI tools, and Canva design.','6 Months',NULL,28000.00,'package',NULL,0.00,NULL,'physical',NULL,NULL,1,'2026-12-30 16:20:31','2026-12-30 16:20:31');
/*!40000 ALTER TABLE `courses` ENABLE KEYS */;
UNLOCK TABLES;

--
-- Dumping data for table `migrations`
--

LOCK TABLES `migrations` WRITE;
/*!40000 ALTER TABLE `migrations` DISABLE KEYS */;
INSERT INTO `migrations` (`id`, `migration`, `batch`) VALUES (1,'2026_12_30_000001_create_alqasim_tables',1);
/*!40000 ALTER TABLE `migrations` ENABLE KEYS */;
UNLOCK TABLES;
/*!40103 SET TIME_ZONE=@OLD_TIME_ZONE */;

/*!40101 SET SQL_MODE=@OLD_SQL_MODE */;
/*!40014 SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS */;
/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
/*!40111 SET SQL_NOTES=@OLD_SQL_NOTES */;

-- Dump completed on 2026-12-30 21:20:49
