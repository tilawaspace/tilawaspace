import { prisma } from "./prisma.js";
/**
 * A "trusted relation" exists when two members already work together:
 * an active teacher–student enrollment, or an accepted/ongoing/completed recitation review.
 * Trusted pairs may always message each other and skip the message-requests folder.
 */
export async function hasTrustedRelation(a, b) {
    const [enrollment, review] = await Promise.all([
        prisma.enrollment.count({
            where: {
                status: "ACTIVE",
                OR: [
                    { teacherId: a, studentId: b },
                    { teacherId: b, studentId: a },
                    // A parent following their child's teacher.
                    { teacherId: a, guardianUserId: b, guardianStatus: "LINKED" },
                    { teacherId: b, guardianUserId: a, guardianStatus: "LINKED" },
                ],
            },
        }),
        prisma.recitationRequest.count({
            where: {
                status: { in: ["ACCEPTED", "SUBMITTED", "COMPLETED"] },
                OR: [{ memberId: a, reviewerId: b }, { memberId: b, reviewerId: a }],
            },
        }),
    ]);
    return enrollment + review > 0;
}
export async function follows(followerId, followingId) {
    return (await prisma.follow.count({ where: { followerId, followingId } })) > 0;
}
//# sourceMappingURL=relations.js.map