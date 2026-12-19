import { prisma } from "../lib/prisma.js";
const round1 = (n) => (n == null ? null : Math.round(n * 10) / 10);
/**
 * Transparent reputation summary, kept as separate dimensions (README §9):
 * community engagement, recitation evaluation (community vs. teacher), reviews, completeness.
 * The overall score is a bounded, explainable blend — it never depends on paid promotion.
 */
export async function computeReputation(userId) {
    const [user, community, teacher, reviews, likesReceived, posts] = await Promise.all([
        prisma.user.findUniqueOrThrow({ where: { id: userId } }),
        prisma.recitationEvaluation.aggregate({
            where: { post: { authorId: userId }, isTeacherReview: false, evaluator: { isBanned: false } },
            _avg: { overall: true },
            _count: true,
        }),
        prisma.recitationEvaluation.aggregate({
            where: { post: { authorId: userId }, isTeacherReview: true, evaluator: { isBanned: false } },
            _avg: { overall: true },
            _count: true,
        }),
        prisma.review.aggregate({ where: { targetId: userId, isHidden: false, author: { isBanned: false } }, _avg: { rating: true }, _count: true }),
        prisma.like.count({ where: { post: { authorId: userId } } }),
        prisma.post.count({ where: { authorId: userId, isHidden: false } }),
    ]);
    const fields = [user.avatarUrl, user.bio, user.country, user.city, user.languages.length ? 1 : null];
    const completeness = Math.round((fields.filter(Boolean).length / fields.length) * 100);
    // Bayesian-smoothed averages so a single rating cannot dominate.
    const smooth = (avg, n, prior = 3, weight = 3) => avg == null ? null : (avg * n + prior * weight) / (n + weight);
    const recitation = smooth(teacher._count + community._count
        ? ((teacher._avg.overall ?? 0) * teacher._count * 2 + (community._avg.overall ?? 0) * community._count) /
            (teacher._count * 2 + community._count)
        : null, teacher._count + community._count);
    const review = smooth(reviews._avg.rating, reviews._count);
    const engagement = Math.min(1, Math.log10(1 + likesReceived + posts * 2) / 3);
    const parts = [[completeness / 100, 0.15], [engagement, 0.25]];
    if (recitation != null)
        parts.push([(recitation - 1) / 4, 0.35]);
    if (review != null)
        parts.push([(review - 1) / 4, 0.25]);
    const totalWeight = parts.reduce((s, [, w]) => s + w, 0);
    const score = Math.round((parts.reduce((s, [v, w]) => s + v * w, 0) / totalWeight) * 100);
    return {
        score,
        completeness,
        engagement: { likesReceived, posts },
        recitation: {
            communityAverage: round1(community._avg.overall),
            communityCount: community._count,
            teacherAverage: round1(teacher._avg.overall),
            teacherCount: teacher._count,
        },
        reviews: { average: round1(reviews._avg.rating), count: reviews._count },
    };
}
//# sourceMappingURL=reputation.js.map