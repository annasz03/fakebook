import "./CreatePost.css";
import PostInput from "./PostInput";
import PostActions from "./PostActions";
import SubmitButton from "./SubmitButton";
import { useState } from "react";

function CreatePost() {
    const [text, setText] = useState("");

    const handleSubmit = async () => {

        await fetch("http://localhost:8080/posts", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text: text
            })
        });

        setText("");
    };

    return (
        <div>
            <PostInput text={text} setText={setText} />
            <PostActions />
            <SubmitButton onClick={handleSubmit} />
        </div>
    );
}

export default CreatePost;