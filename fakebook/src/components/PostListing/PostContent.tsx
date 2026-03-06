import type { Post } from "./types";

interface PostContentProps {
  post: Post;
}

function PostContent({ post }: PostContentProps) {
  return (
    <div>
      {post.text}
    </div>
  );
}

export default PostContent;