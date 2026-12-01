import { useI18n } from "../lib/i18n";
import type { Post } from "../lib/types";
import { PostCard } from "../components/PostCard";
import { InfiniteList, PageHeader } from "../components/ui";

export function SavedPage() {
  const { t } = useI18n();
  return (
    <div className="narrow">
      <PageHeader title={t("nav.saved")} />
      <InfiniteList<Post> queryKey={["posts", "saved"]} path="/posts/saved" render={(p) => <PostCard post={p} />} />
    </div>
  );
}
