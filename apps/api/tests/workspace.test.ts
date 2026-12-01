import { describe, expect, it } from "vitest";
import { api, auth, makeAdmin, makeTeacher, register } from "./helpers.js";

describe("teacher workspace", () => {
  it("is only available to teachers", async () => {
    const u = await register();
    expect((await api().get("/api/v1/workspace/dashboard").set(auth(u.token))).status).toBe(403);
    await makeTeacher(u.token);
    expect((await api().get("/api/v1/workspace/dashboard").set(auth(u.token))).status).toBe(200);
  });

  it("invitation, lessons, attendance, assessments, reports, certificates", async () => {
    const teacher = await register();
    await makeTeacher(teacher.token);
    const student = await register();
    const T = auth(teacher.token);
    const S = auth(student.token);

    const group = await api().post("/api/v1/workspace/groups").set(T).send({ name: "Evening halaqa" });
    const inv = await api().post("/api/v1/workspace/students").set(T).send({ username: student.user.username, groupId: group.body.group.id, privateNotes: "secret" });
    expect(inv.status).toBe(201);
    expect(inv.body.student.status).toBe("INVITED");
    const dup = await api().post("/api/v1/workspace/students").set(T).send({ username: student.user.username });
    expect(dup.status).toBe(400);

    // Teacher cannot force-activate a member.
    expect((await api().patch(`/api/v1/workspace/students/${inv.body.student.id}`).set(T).send({ status: "ACTIVE" })).status).toBe(400);

    const mine = await api().get("/api/v1/learning/enrollments").set(S);
    expect(mine.body.enrollments).toHaveLength(1);
    expect(mine.body.enrollments[0].privateNotes).toBeUndefined();
    const accept = await api().post(`/api/v1/learning/enrollments/${inv.body.student.id}/respond`).set(S).send({ accept: true });
    expect(accept.body.enrollment.status).toBe("ACTIVE");

    const offline = await api().post("/api/v1/workspace/students").set(T).send({ studentName: "Abdullah", groupId: group.body.group.id });
    expect(offline.body.student.status).toBe("ACTIVE");

    const lessons = await api().post("/api/v1/workspace/lessons").set(T).send({
      title: "Hifz", startsAt: new Date(Date.now() - 3600_000).toISOString(), groupId: group.body.group.id, recurrence: "WEEKLY", occurrences: 4,
    });
    expect(lessons.status).toBe(201);
    expect(lessons.body.lessons).toHaveLength(4);
    const lessonId = lessons.body.lessons[0].id;

    const detail = await api().get(`/api/v1/workspace/lessons/${lessonId}`).set(T);
    expect(detail.body.students).toHaveLength(2);

    const att = await api().put(`/api/v1/workspace/lessons/${lessonId}/attendance`).set(T).send({
      records: [
        { enrollmentId: inv.body.student.id, status: "ABSENT" },
        { enrollmentId: offline.body.student.id, status: "PRESENT" },
      ],
    });
    expect(att.status).toBe(200);

    const month = new Date().toISOString().slice(0, 7);
    await api().post(`/api/v1/workspace/students/${inv.body.student.id}/progress`).set(T).send({ surahNumber: 67, ayahFrom: 1, ayahTo: 10 });
    const badProgress = await api().post(`/api/v1/workspace/students/${inv.body.student.id}/progress`).set(T).send({ surahNumber: 112, ayahFrom: 1, ayahTo: 10 });
    expect(badProgress.status).toBe(400);
    await api().post(`/api/v1/workspace/students/${inv.body.student.id}/assessments`).set(T).send({ memorization: 9, tajweed: 5, revision: 4 });

    const report = await api().get(`/api/v1/workspace/students/${inv.body.student.id}/reports/${month}`).set(T);
    expect(report.body.report.memorization.newAyahs).toBe(10);
    expect(report.body.report.attendance.rate).toBe(0);
    expect(report.body.report.recommendations).toEqual(expect.arrayContaining(["IMPROVE_ATTENDANCE", "MORE_REVISION", "FOCUS_TAJWEED"]));
    const studentView = await api().get(`/api/v1/learning/enrollments/${inv.body.student.id}/reports/${month}`).set(S);
    expect(studentView.body.report.memorization.newAyahs).toBe(10);

    const som = await api().put(`/api/v1/workspace/student-of-month/${month}`).set(T).send({ enrollmentId: offline.body.student.id });
    expect(som.status).toBe(200);

    const cert = await api().post("/api/v1/workspace/certificates").set(T).send({
      enrollmentId: inv.body.student.id, type: "MEMORIZATION", title: "Juz Tabarak", description: "Completed memorization of Juz Tabarak",
    });
    expect(cert.status).toBe(201);
    const verify = await api().get(`/api/v1/certificates/${cert.body.certificate.refNumber}`);
    expect(verify.body.valid).toBe(true);
    expect(verify.body.certificate.recipientName).toBe(accept.body.enrollment.studentName);

    const notifTypes = (await api().get("/api/v1/notifications").set(S)).body.data.map((n: { type: string }) => n.type);
    expect(notifTypes).toEqual(expect.arrayContaining(["INVITATION", "LESSON_SCHEDULED", "ABSENCE", "ASSESSMENT", "CERTIFICATE"]));

    const dash = await api().get("/api/v1/workspace/dashboard").set(T);
    expect(dash.body.students.active).toBe(2);
    expect(dash.body.attendanceThisMonth.rate).toBe(50);
  });

  it("isolates teachers from each other's students", async () => {
    const t1 = await register();
    const t2 = await register();
    await makeTeacher(t1.token);
    await makeTeacher(t2.token);
    const s = await api().post("/api/v1/workspace/students").set(auth(t1.token)).send({ studentName: "Private" });
    const id = s.body.student.id;
    expect((await api().get(`/api/v1/workspace/students/${id}`).set(auth(t2.token))).status).toBe(404);
    expect((await api().post(`/api/v1/workspace/students/${id}/assessments`).set(auth(t2.token)).send({ memorization: 1 })).status).toBe(404);
    const lesson = await api().post("/api/v1/workspace/lessons").set(auth(t2.token)).send({ title: "x", startsAt: new Date().toISOString() });
    const att = await api().put(`/api/v1/workspace/lessons/${lesson.body.lessons[0].id}/attendance`).set(auth(t2.token)).send({ records: [{ enrollmentId: id, status: "PRESENT" }] });
    expect(att.status).toBe(403);
  });
});

describe("moderation", () => {
  it("reports flow to admins who can hide content", async () => {
    const author = await register();
    const reporter = await register();
    const admin = await register();
    await makeAdmin(admin.user.id);
    const p = await api().post("/api/v1/posts").set(auth(author.token)).send({ content: "spam spam" });
    const r = await api().post("/api/v1/reports").set(auth(reporter.token)).send({ targetType: "POST", targetId: p.body.post.id, reason: "SPAM" });
    expect(r.status).toBe(201);
    expect((await api().get("/api/v1/admin/reports").set(auth(reporter.token))).status).toBe(403);
    const list = await api().get("/api/v1/admin/reports").set(auth(admin.token));
    const report = list.body.data.find((x: { targetId: string }) => x.targetId === p.body.post.id);
    expect(report.target.content).toBe("spam spam");
    await api().post(`/api/v1/admin/reports/${report.id}/resolve`).set(auth(admin.token)).send({ action: "HIDE" });
    expect((await api().get(`/api/v1/posts/${p.body.post.id}`)).status).toBe(404);
    const stats = await api().get("/api/v1/admin/stats").set(auth(admin.token));
    expect(stats.body.users.total).toBeGreaterThan(0);
  });
});
