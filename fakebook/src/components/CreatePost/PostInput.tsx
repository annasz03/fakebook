import { type ChangeEvent, useRef } from "react";
import { InputTextarea } from "primereact/inputtextarea";
import { Button } from "primereact/button";

type PostInputProps = {
  text: string;
  setText: React.Dispatch<React.SetStateAction<string>>;
  imageBase64: string | null;
  setImageBase64: React.Dispatch<React.SetStateAction<string | null>>;
  videoBase64: string | null;
  setVideoBase64: React.Dispatch<React.SetStateAction<string | null>>;
};

function PostInput({ text, setText, imageBase64, setImageBase64, videoBase64, setVideoBase64 }: PostInputProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoInputRef = useRef<HTMLInputElement>(null);

  const handleImageChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Ellenőrizzük a fájl méretét (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      alert("A kép túl nagy! Maximum 5MB méret engedélyezett.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImageBase64(reader.result as string);
      setVideoBase64(null);
    };
    reader.readAsDataURL(file);
  };

  const handleVideoChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 20 * 1024 * 1024) {
      alert("A videó túl nagy! Maximum 20MB méret engedélyezett.");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setVideoBase64(reader.result as string);
      setImageBase64(null);
    };
    reader.readAsDataURL(file);
  };

  const handleImageButtonClick = () => {
    fileInputRef.current?.click();
  };

  const handleVideoButtonClick = () => {
    videoInputRef.current?.click();
  };

  return (
    <div className="flex flex-column gap-3">

      <InputTextarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        rows={3}
        autoResize
        placeholder="Mi jár a fejedben?"
        className="w-full"
      />

      {/* Kép feltöltés */}
      <div>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleImageChange}
          style={{ display: "none" }}
        />
        <Button
          label="Kép hozzáadása"
          icon="pi pi-image"
          type="button"
          className="p-button-outlined"
          onClick={handleImageButtonClick}
        />
        <input
          ref={videoInputRef}
          type="file"
          accept="video/*"
          onChange={handleVideoChange}
          style={{ display: "none" }}
        />
        <Button
          label="Videó hozzáadása"
          icon="pi pi-video"
          type="button"
          className="p-button-outlined ml-2"
          onClick={handleVideoButtonClick}
        />
        {imageBase64 && (
          <small className="ml-2 text-green-600">✓ Kép kiválasztva</small>
        )}
        {videoBase64 && (
          <small className="ml-2 text-green-600">✓ Videó kiválasztva</small>
        )}
      </div>

      {/* Preview */}
      {imageBase64 && (
        <div className="flex flex-column gap-2">
          <small>Kép előnézet:</small>
          <img
            src={imageBase64}
            alt="Preview"
            className="border-round shadow-1"
            style={{ maxWidth: "100%", maxHeight: "200px", objectFit: "cover" }}
          />

          <Button
            label="Eltávolítás"
            icon="pi pi-times"
            className="p-button-danger p-button-sm w-10rem"
            onClick={() => setImageBase64(null)}
          />
        </div>
      )}

      {videoBase64 && (
        <div className="flex flex-column gap-2">
          <small>Videó előnézet:</small>
          <video
            src={videoBase64}
            controls
            className="border-round shadow-1"
            style={{ maxWidth: "100%", maxHeight: "280px", background: "#000" }}
          />

          <Button
            label="Eltávolítás"
            icon="pi pi-times"
            className="p-button-danger p-button-sm w-10rem"
            onClick={() => setVideoBase64(null)}
          />
        </div>
      )}

    </div>
  );
}

export default PostInput;