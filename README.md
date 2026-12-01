# TilawaSpace – Quran Community & Social Platform

**Website:** https://tilawaspace.com  
**Project Name:** TilawaSpace (مجتمع تلاوة)  
**Tagline:** Recite. Share. Learn. Connect.  
**Project Type:** Quran-Focused Social Network & Educational Community  
**Platforms:** Web, Android, iOS, and Huawei  
**Business Model:** Non-Commercial, Community-Driven Platform

> ## 🚧 Development status
>
> **Phase 1 (website and backend foundation) has started.** This repository contains a working MVP:
>
> - **`apps/api`**: REST API with PostgreSQL, Prisma, Express and TypeScript. It covers authentication, personal, teacher and institution profiles, the social feed, recitation upload and evaluation, comments, likes, follows, blocks, the teacher, institution and opportunity directories, reviews, notifications, reporting and moderation, prayer times, Qibla and Hijri date, and the full teacher workspace (students, invitations, groups, lessons, attendance, assessments, memorization progress, monthly reports, Student of the Month, and certificates with public verification), private messaging with message requests, recitation review (تسميع ومراجعة) by teachers and volunteers, and a Kids section (أطفالي) where parents follow their children's teachers and progress, with memorization games in a PIN-locked kids mode.
> - **`apps/web`**: responsive React website in Arabic and English with full RTL support.
>
> Quick start (needs PostgreSQL): `npm install && cp apps/api/.env.example apps/api/.env && npm run db:migrate && npm run db:seed`, then run `npm run dev:api` and `npm run dev:web`.
> See **[docs/DEVELOPMENT.md](docs/DEVELOPMENT.md)** for setup, **[docs/API.md](docs/API.md)** for the API reference used by the future mobile apps, and **[docs/LAUNCH.md](docs/LAUNCH.md)** for the go-live checklist.

---

## 1. Project Overview

**Tilawa** is a dedicated social media platform and digital community for people who love, read, listen to, teach, memorize, and learn the Holy Quran.

The platform aims to connect Quran reciters, listeners, Quran teachers (Huffaz), parents, students, Quran learning centers, and Islamic educational institutions in one place.

Unlike traditional social media platforms, Tilawa is exclusively focused on Quran-related content, education, recitation, and community interaction.

Anyone can create a personal profile or an institutional page, publish audio recordings, videos, images, and educational content, interact with other members, and build a reputation within the Quran community.

The platform also allows Quran teachers to promote their teaching services, whether free or paid, online or in person, while providing dedicated tools to manage their students and educational activities.

**The main mission of Tilawa is to serve the Quran community, not to generate profit.**

Tilawa will not be built around advertising revenue, paid engagement, or commercial monetization. Its primary purpose is to provide a useful, accessible, and respectful environment for Quran-related activities.

---

## 2. Project Vision & Objectives

Our vision is to create a global digital community where anyone can:

- Share their Quran recitation with the world.
- Listen to Quran recitations from different people and countries.
- Practice recitation and receive constructive feedback.
- Find qualified Quran teachers and memorization centers.
- Discover free and paid Quran learning opportunities.
- Help children and family members find Quran teachers.
- Build a personal identity and reputation in the Quran community.
- Manage Quran memorization students through dedicated teacher tools.
- Connect Quran learners, teachers, parents, and institutions.

Tilawa should become a trusted destination for anyone looking for Quran-related content, learning, or educational opportunities.

---

## 3. User Types & Profiles

The platform should support different user types, with flexible profiles and permissions.

### 3.1 Personal Profiles

Any registered user can create a personal profile.

Examples:

- Quran reciters.
- Quran listeners.
- People practicing Quran recitation.
- Quran memorization students.
- Parents looking for Quran teachers.
- People interested in Quranic content.

Profile information may include:

- Profile picture and cover image.
- Display name and username.
- Country and city.
- Short biography.
- Languages.
- Interests.
- Quran-related skills and achievements.
- Published audio, video, and image posts.
- Followers and following.
- Recitation ratings and community reviews.
- Overall profile score.
- Contact information (optional and privacy-controlled).

### 3.2 Quran Teacher Profiles (Hafiz / Qari)

Any user can upgrade their personal profile into a professional Quran teacher profile.

Teachers can advertise their services and teaching availability.

Teacher profiles should support:

- Quran memorization (Hifz).
- Quran recitation and correction.
- Tajweed teaching.
- Quran reading for beginners.
- Children's Quran education.
- Online Quran classes.
- In-person teaching.
- Home visits.
- Teaching at a Quran center or institution.
- Free or paid teaching services.

Teachers can publish:

- Teaching announcements.
- Available schedules.
- Teaching locations.
- Online teaching options.
- Pricing information, if applicable.
- Experience and qualifications.
- Student reviews and ratings.
- Contact information.

### 3.3 Educational Institutions

Quran centers, Islamic schools, educational organizations, and Quran memorization institutions can create dedicated organizational profiles.

Institutional features:

- Institution name and logo.
- Cover image.
- About section.
- Country, city, and address.
- Contact details.
- Website and social media links.
- Available educational programs.
- Teachers and staff.
- Published announcements.
- Photos and videos.
- Student registration information.
- Reviews and ratings.

---

## 4. Social Media & Community Features

This is the core of Tilawa.

### 4.1 Publishing Content

Users can publish different types of Quran-related content:

- Audio recordings of Quran recitation.
- Quran recitation videos.
- Images and educational posters.
- Quran memorization achievements.
- Educational announcements.
- Teaching advertisements.
- Quran-related discussions and posts.

Each post should support:

- Description and captions.
- Surah selection.
- Ayah or verse reference (optional).
- Audio and video playback.
- Likes and reactions.
- Comments.
- Sharing.
- Reporting inappropriate content.
- Saving posts.
- Privacy settings.

### 4.2 Quran Recitation Upload & Evaluation

One of Tilawa's most important features.

Users can upload their Quran recitation recordings to receive feedback from the community.

Example workflow:

1. A user selects a Surah or specific Ayah.
2. Records or uploads an audio file or video.
3. Publishes the recitation.
4. Other members listen to the recording.
5. Members can provide feedback and evaluations.
6. The user receives notifications about new reviews.
7. The recitation and profile scores can be updated based on the evaluation system.

Evaluation criteria may include:

- Pronunciation.
- Tajweed.
- Makharij Al-Huruf.
- Fluency.
- Memorization accuracy.
- Overall recitation quality.

The evaluation system should distinguish between ordinary community feedback and reviews from verified or qualified Quran teachers.

Ratings must be constructive and respectful, avoiding inappropriate competition or discouraging beginners.

### 4.3 Community Feed

The homepage should provide a personalized feed showing:

- New Quran recitations.
- Popular reciters.
- Recommended Quran teachers.
- Educational institution updates.
- New teaching opportunities.
- Quran memorization achievements.
- Community discussions.
- Content from followed users.

Users should be able to discover content by:

- Country.
- Language.
- Surah.
- Content type.
- Recitation category.
- Teacher or institution.
- Popularity and recent activity.

### 4.4 Following & Interaction

Standard social features:

- Follow and unfollow users.
- Follow educational institutions.
- Like and comment.
- Share posts.
- Bookmark content.
- Report users or posts.
- Private messaging (subject to privacy and safety policies).
- Notifications.

---

## 5. Quran Teachers & Student Management Workspace

This is a major feature that differentiates Tilawa from ordinary social media platforms.

A Quran teacher should be able to transform their profile into a professional workspace for managing their students.

### 5.1 Teacher Dashboard

Teachers can access a dedicated dashboard containing:

- Total students.
- Active students.
- Pending invitations.
- Upcoming lessons.
- Attendance statistics.
- Student progress.
- Recent assessments.
- Monthly performance reports.
- Notifications and announcements.

### 5.2 Student Management

Teachers can:

- Invite students to join their learning group.
- Add existing Tilawa members as students.
- Send private invitations.
- Organize students into groups.
- Create individual student profiles within their workspace.
- Manage student information.
- Assign memorization targets.
- Track memorization progress.
- Record daily and monthly assessments.
- Add private educational notes.
- Monitor attendance.

Students should have the ability to accept or decline invitations.

### 5.3 Lesson Scheduling

Teachers can:

- Create lesson schedules.
- Assign lessons to individual students or groups.
- Set recurring lesson times.
- Update lesson dates and times.
- Send lesson reminders.
- Notify students about cancellations or schedule changes.
- Record attendance and absence.

### 5.4 Student Evaluation & Progress Tracking

Teachers can evaluate students based on:

- Memorization progress.
- Recitation quality.
- Tajweed.
- Revision performance.
- Attendance.
- Commitment.
- Overall development.

Each student should have a progress history.

### 5.5 Monthly Reports

Teachers can generate monthly student reports containing:

- Memorized Surahs and Ayahs.
- New memorization progress.
- Revision progress.
- Assessment results.
- Attendance percentage.
- Teacher comments.
- Recommendations for improvement.

Students and parents can access their reports based on permissions.

### 5.6 Student of the Month

Teachers can select a Student of the Month.

Features:

- Monthly student selection.
- Recognition badges.
- Achievement announcements.
- Dedicated profile achievements.
- Notifications to students and parents.

### 5.7 Certificates of Appreciation

Teachers can generate digital certificates through Tilawa.

Examples:

- Certificate of Quran Memorization.
- Certificate of Achievement.
- Certificate of Excellence in Recitation.
- Certificate of Commitment.
- Student of the Month.
- Completion of a memorization level.

Certificates should include:

- Tilawa branding.
- Student name.
- Teacher or institution name.
- Achievement description.
- Issue date.
- Certificate reference number.
- Optional verification page or QR code.

**Important:** Certificates must clearly identify the issuing teacher or institution. Tilawa provides the certificate-generation infrastructure and does not independently certify religious qualifications.

---

## 6. Quran Teacher & Learning Opportunities Directory

Tilawa should help parents and students discover suitable Quran teachers and institutions.

A dedicated discovery section should allow users to search for:

- Quran memorization teachers.
- Qualified Quran reciters.
- Tajweed teachers.
- Quran learning centers.
- Online Quran academies.
- Children's Quran teachers.
- Female Quran teachers.
- Male Quran teachers.

Search filters:

- Country.
- City.
- Nearby location.
- Online or offline.
- Home visits.
- Teaching at a center.
- Free or paid.
- Price range.
- Teaching languages.
- Age groups.
- Teaching specializations.
- Reviews and ratings.

Teachers and institutions can publish opportunities such as:

- Free Quran memorization classes.
- Paid Quran lessons.
- Volunteer teaching opportunities.
- Online Quran courses.
- Home Quran teaching.
- New student registration.
- Quran memorization groups.

Each opportunity should have its own details page and contact options.

Users must control which contact information is publicly visible.

---

## 7. Islamic & Quran-Related Utilities

Although the main purpose of Tilawa is social media and Quran-related content, the platform can provide additional Islamic utilities.

Potential features:

- Prayer times based on the user's country and city.
- Qibla direction.
- Hijri calendar.
- Daily Quran verses.
- Daily remembrance (Azkar).
- Quran reading and listening.
- Surah and Ayah reference lookup.
- Quran reading progress.
- Personal memorization tracker.
- Ramadan-related utilities.
- Islamic reminders.

These utilities should complement the community rather than distract from the primary platform.

---

## 8. Notifications & Communication

The notification system should support:

- New followers.
- Likes and comments.
- New reviews.
- Replies to comments.
- New messages.
- Teacher invitations.
- Student invitation acceptance.
- Upcoming lessons.
- Lesson reminders.
- Absence announcements.
- Student assessment updates.
- Monthly reports.
- New certificates.
- Institution announcements.

Notifications should be available through:

- In-app notifications.
- Push notifications.
- Email notifications (optional).

Users should be able to manage their notification preferences.

---

## 9. Reputation, Ratings & Trust System

Tilawa should have a transparent reputation system.

Each profile may display:

- Community engagement.
- Recitation reviews.
- Teacher reviews.
- Verified qualifications.
- Educational achievements.
- Student feedback.
- Profile completeness.
- Contribution history.

The platform should distinguish between:

1. **Community Reputation:** Based on positive contributions and interactions.
2. **Recitation Evaluation:** Feedback on specific audio or video recordings.
3. **Teacher Reputation:** Based on verified teaching experience and student feedback.
4. **Institution Reputation:** Based on genuine community reviews and institutional information.

The scoring system must be designed carefully to avoid fake reviews, manipulation, harassment, and unfair ratings.

---

## 10. Privacy, Safety & Content Moderation

Because Tilawa is a Quran-focused community and may be used by children and families, privacy and safety are essential.

Requirements:

- Secure user authentication.
- Account privacy settings.
- Content reporting.
- User blocking.
- Comment moderation.
- Spam prevention.
- Fake account detection.
- Teacher verification options.
- Institutional verification.
- Safe communication policies.
- Parental controls and appropriate child-safety protections.
- Protection of private student records.
- Role-based access to teacher workspaces.
- Secure storage of uploaded media.

Children's accounts and communication must follow applicable child privacy and safety requirements.

Tilawa should maintain clear community guidelines emphasizing respect, constructive feedback, and appropriate Quran-related content.

---

## 11. Non-Commercial Mission

Tilawa is designed as a community service project.

The platform's primary purpose is not financial profit.

The following principles should guide development:

- No advertising-driven business model.
- No selling user information.
- No paid ranking or artificial promotion.
- No requirement to pay to publish recitations.
- No requirement to pay to listen to community content.
- Core community features should remain accessible to everyone.

Teachers may independently advertise free or paid educational services, but Tilawa itself should not take commissions or become a marketplace unless its mission and policies are explicitly reconsidered.

The platform should prioritize accessibility, trust, and community benefit.

---

# 12. Technical Development Roadmap

Development will be divided into independent phases to ensure a stable foundation and gradual feature delivery.

## Phase 1 – Website & Backend Foundation

**Priority: Highest**

Build the complete backend infrastructure and responsive website first.

### Backend Development

- Project architecture.
- Database design.
- Authentication and registration.
- User and profile management.
- Personal and institutional accounts.
- Role and permission management.
- Social posts and media management.
- Audio and video uploads.
- Comments, likes, and follows.
- Quran references and Surah database.
- Reviews and ratings.
- Search and discovery.
- Notifications.
- Teacher workspace.
- Student management.
- Lesson scheduling.
- Attendance and assessments.
- Certificates.
- Administrative dashboard.
- Content moderation.
- API architecture for mobile applications.

### Website Development

- Homepage.
- Registration and login.
- User profiles.
- Institutional profiles.
- Social media feed.
- Create and publish posts.
- Audio and video playback.
- Recitation upload and evaluation.
- Search and discovery.
- Quran teachers directory.
- Educational institutions directory.
- Teacher dashboard.
- Student management.
- Lesson management.
- Notifications.
- Prayer times and Islamic utilities.
- Responsive mobile-friendly design.

**Phase 1 Deliverable:** A fully functional responsive website with a production-ready backend and documented APIs.

## Phase 2 – Android Application

Develop the Android application using the existing backend APIs.

Main features:

- Registration and login.
- User profiles.
- Social feed.
- Audio and video publishing.
- Quran recitation recording and uploading.
- Audio and video playback.
- Community interaction.
- Search and discovery.
- Teacher and institution profiles.
- Teacher workspace.
- Student management.
- Lesson notifications.
- Push notifications.
- Prayer times and Islamic utilities.

The Android application should provide a smooth native mobile experience.

## Phase 3 – iOS Application

Develop the iOS application with feature parity with Android.

Requirements:

- iPhone-compatible UI.
- Secure authentication.
- Audio recording and uploading.
- Video recording and publishing.
- Background audio playback where appropriate.
- Push notifications.
- Social features.
- Teacher and student management.
- Prayer times and Islamic utilities.

## Phase 4 – Huawei Application

Develop and publish a Huawei-compatible application.

Requirements:

- Huawei AppGallery distribution.
- Huawei Push Kit integration.
- Compatible authentication and APIs.
- Audio and video functionality.
- Social features.
- Teacher workspace.
- Notifications.
- Huawei device compatibility testing.

## Phase 5 – Advanced Features & Expansion

Potential future improvements:

- AI-assisted Quran recitation analysis.
- Tajweed feedback assistance.
- Pronunciation analysis.
- Advanced memorization tracking.
- Personalized Quran learning recommendations.
- Advanced teacher analytics.
- Verified teacher qualifications.
- Live Quran learning sessions.
- Group Quran memorization programs.
- Advanced Quran search and discovery.
- Multilingual expansion.

AI-assisted evaluations should always be clearly identified as automated assistance and should not replace qualified human Quran teachers.

---

# 13. Suggested Project Modules

The backend should be organized into independent modules to make development and maintenance easier.

1. Authentication & User Management
2. Personal Profiles
3. Institutional Profiles
4. Social Feed
5. Posts & Media Management
6. Audio & Video Processing
7. Quran Database & References
8. Recitation Evaluation
9. Comments & Reactions
10. Followers & Connections
11. Search & Discovery
12. Teachers Directory
13. Educational Institutions Directory
14. Teacher Workspace
15. Student Management
16. Lesson Scheduling
17. Attendance Management
18. Student Assessments
19. Monthly Reports
20. Certificates Management
21. Notifications
22. Messaging & Communication
23. Prayer Times & Islamic Utilities
24. Ratings & Reputation
25. Content Moderation
26. Administration & System Settings

Each module should have clear responsibilities, permissions, API endpoints, and database relationships.

---

# 14. Important Development Principles

The following principles must be followed throughout the project:

- Build a scalable architecture from the beginning.
- Design the backend API-first to support all applications.
- Use reusable components and services.
- Support Arabic and English from the beginning.
- Implement full RTL and LTR support.
- Design the database to support future expansion.
- Optimize audio and video uploads and streaming.
- Use appropriate media storage and CDN infrastructure.
- Implement secure authentication and authorization.
- Apply strict access control to teacher and student data.
- Maintain API documentation.
- Implement logging, monitoring, and error handling.
- Write automated tests for critical business logic.
- Avoid unnecessary complexity in the first release.
- Keep the website and mobile applications consistent.

---

# 15. Initial MVP Priorities

The first release should focus on the essential community experience.

### MVP – Community

- Registration and login.
- Personal profiles.
- Teacher and institution profiles.
- Publishing audio, video, and images.
- Quran recitation uploads.
- Listening and viewing.
- Likes and comments.
- Following users.
- Basic search.
- Quran teacher directory.
- Basic reviews and ratings.
- Notifications.
- Admin moderation.

### MVP – Teacher Workspace

- Upgrade profile to teacher profile.
- Invite students.
- Add and manage students.
- Create lesson schedules.
- Record attendance.
- Add student evaluations.
- Basic student progress tracking.

Advanced certificates, AI analysis, sophisticated reporting, and additional Islamic utilities can follow in later releases.

---

# 16. Project Success Criteria

Tilawa's success should be measured by its positive impact on the Quran community.

Key metrics:

- Registered community members.
- Active Quran reciters.
- Number of published recitations.
- Total listening activity.
- Constructive reviews and evaluations.
- Active Quran teachers.
- Registered educational institutions.
- Students managed through teacher workspaces.
- Quran learning opportunities published.
- Successful connections between students and teachers.
- User retention and community engagement.

**The ultimate goal is to make Quran recitation, learning, teaching, and community participation more accessible to everyone.**

---

## Final Vision

**Tilawa is more than a Quran application. It is a digital home for the Quran community.**

A place where a beginner can share their first recitation, a talented Qari can share their voice, a parent can find a trusted Quran teacher for their child, a Hafiz can manage their students, and an educational institution can connect with people looking to learn the Holy Quran.

**Tilawa – Recite. Share. Learn. Connect.**

تلاوة – مجتمع يجمع أهل القرآن.
