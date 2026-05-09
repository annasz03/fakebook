import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch } from "../../store";
import { createPost, selectPostsLoading, selectPostsError } from "../../features/posts/postSlice";

import { Card } from "primereact/card";
import { Button } from "primereact/button";

import PostInput from "./PostInput";
import PostListing from "../PostListing/PostListing";

function CreatePost() {
  const [text, setText] = useState("");
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [videoBase64, setVideoBase64] = useState<string | null>(null);

  const dispatch = useDispatch<AppDispatch>();
  const loading = useSelector(selectPostsLoading);
  const error = useSelector(selectPostsError);

  const token = localStorage.getItem("token");
  const username = localStorage.getItem("username");

  const handleSubmit = async () => {
    if ((!text.trim() && !imageBase64 && !videoBase64) || !username || !token) return;

    await dispatch(createPost({ text, username, token, imageBase64, videoBase64 }));
    setText("");
    setImageBase64(null);
    setVideoBase64(null);
  };

  return (
    <div>
      <Card className="mb-3 shadow-2 border-round-xl">
        <PostInput
          text={text}
          setText={setText}
          imageBase64={imageBase64}
          setImageBase64={setImageBase64}
          videoBase64={videoBase64}
          setVideoBase64={setVideoBase64}
        />

        <Button
          label="Posztolás"
          icon="pi pi-send"
          onClick={handleSubmit}
          loading={loading}
          className="w-full mt-3"
        />

        {error && <small className="text-red-500">{error}</small>}
      </Card>

      <PostListing />
    </div>
  );
}

export default CreatePost;