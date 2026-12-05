import { describe, expect, it } from "vitest";
import { api, auth, register } from "./helpers.js";

describe("followers privacy", () => {
  it("only the member sees their own followers / following; others see counts only", async () => {
    const a = await register();
    const b = await register();
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    const mine = await api().get(`/api/v1/users/${a.user.username}/followers`).set(auth(a.token));
    expect(mine.status).toBe(200);
    expect(mine.body.data.map((u: { id: string }) => u.id)).toEqual([b.user.id]);
    expect((await api().get(`/api/v1/users/${b.user.username}/following`).set(auth(b.token))).body.data[0].id).toBe(a.user.id);
    // Someone else (or a guest) can't list them.
    expect((await api().get(`/api/v1/users/${a.user.username}/followers`).set(auth(b.token))).status).toBe(403);
    expect((await api().get(`/api/v1/users/${b.user.username}/following`).set(auth(a.token))).status).toBe(403);
    expect((await api().get(`/api/v1/users/${a.user.username}/followers`)).status).toBe(401);
    const profile = await api().get(`/api/v1/users/${a.user.username}`).set(auth(b.token));
    expect(profile.body.user.stats.followers).toBe(1);
  });

  it("unfollow and remove a follower", async () => {
    const a = await register();
    const b = await register();
    const c = await register();
    await api().post(`/api/v1/users/${a.user.id}/follow`).set(auth(b.token));
    await api().post(`/api/v1/users/${c.user.id}/follow`).set(auth(a.token));
    // a removes follower b
    expect((await api().delete(`/api/v1/users/me/followers/${b.user.id}`).set(auth(a.token))).body.removed).toBe(true);
    expect((await api().get(`/api/v1/users/${a.user.username}/followers`).set(auth(a.token))).body.data).toHaveLength(0);
    // a unfollows c
    await api().delete(`/api/v1/users/${c.user.id}/follow`).set(auth(a.token));
    expect((await api().get(`/api/v1/users/${a.user.username}/following`).set(auth(a.token))).body.data).toHaveLength(0);
  });
});
