import { prisma } from "./prisma.js";
/** IDs of users the viewer has blocked or been blocked by. */
export async function blockedIds(userId) {
    if (!userId)
        return [];
    const rows = await prisma.block.findMany({
        where: { OR: [{ blockerId: userId }, { blockedId: userId }] },
    });
    return rows.map((b) => (b.blockerId === userId ? b.blockedId : b.blockerId));
}
export async function isBlockedBetween(a, b) {
    const n = await prisma.block.count({
        where: { OR: [{ blockerId: a, blockedId: b }, { blockerId: b, blockedId: a }] },
    });
    return n > 0;
}
//# sourceMappingURL=blocks.js.map