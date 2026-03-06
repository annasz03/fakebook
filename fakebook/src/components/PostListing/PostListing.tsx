// PostListing.tsx
import { useState, useEffect } from "react";
import PostContent from "./PostContent";

interface Post {
  id: string;
  text: string;
}

function PostListing() {
  const [posts, setPosts] = useState<Post[]>([]);

  useEffect(() => {
    const fetchPosts = async () => {
      try {
        const response = await fetch("http://localhost:8080/posts");
        if (!response.ok) {
          throw new Error("Hiba a lekérés során");
        }
        const data: Post[] = await response.json();
        setPosts(data);
      } catch (error) {
        console.error("Hiba a postok lekérésekor:", error);
      }
    };

    fetchPosts();
  }, []);

  return (
    <div>
      {posts.map((post) => (
        <PostContent key={post.id} post={post} />
      ))}
    </div>
  );
}

export default PostListing;