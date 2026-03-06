type PostInputProps = {
  text: string;
  setText: React.Dispatch<React.SetStateAction<string>>;
}

function PostInput({text , setText}: PostInputProps){
    return (
        <div>
            <textarea placeholder="Mi jár a fejedben?" value={text} onChange={(e) => setText(e.target.value)}>

            </textarea>
        </div>
    );
}

export default PostInput;