import { useRef, useState } from "react";
import { useChatStore } from "../store/useChatStore";
import { Image, Paperclip, Send, Smile, X } from "lucide-react";
import toast from "react-hot-toast";
import data from "@emoji-mart/data";
import Picker from "@emoji-mart/react";

const MessageInput = () => {
  const [text, setText] = useState("");
  const [imagePreview, setImagePreview] = useState(null);
  const fileInputRef = useRef(null);
  const textInputRef = useRef(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const { sendMessage, sendFile } = useChatStore();

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file");
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const docInputRef = useRef(null);
  const handleDocChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    // Basic size limit (10MB) aligned with backend
    if (file.size > 10 * 1024 * 1024) {
      toast.error("File too large (max 10MB)");
      e.target.value = "";
      return;
    }
    try {
      await sendFile(file);
      e.target.value = "";
    } catch (err) {
      toast.error("Failed to send file");
    }
  };

  const removeImage = () => {
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!text.trim() && !imagePreview) return;

    try {
      await sendMessage({
        text: text.trim(),
        image: imagePreview,
      });

      // Clear form
      setText("");
      setImagePreview(null);
      if (fileInputRef.current) fileInputRef.current.value = "";
      setShowEmoji(false);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const insertAtCursor = (emoji) => {
    const input = textInputRef.current;
    const start = input?.selectionStart ?? text.length;
    const end = input?.selectionEnd ?? text.length;
    const newText = text.slice(0, start) + emoji + text.slice(end);
    setText(newText);
    // restore cursor after state update
    requestAnimationFrame(() => {
      if (input) {
        const pos = start + emoji.length;
        input.selectionStart = input.selectionEnd = pos;
        input.focus();
      }
    });
  };

  return (
    <div className="p-4 w-full">
      {imagePreview && (
        <div className="mb-3 flex items-center gap-2">
          <div className="relative">
            <img
              src={imagePreview}
              alt="Preview"
              className="w-20 h-20 object-cover rounded-lg border border-zinc-700"
            />
            <button
              onClick={removeImage}
              className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-base-300
              flex items-center justify-center"
              type="button"
            >
              <X className="size-3" />
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSendMessage} className="flex items-center gap-2 relative">
        <div className="flex-1 flex gap-2">
          <input
            type="text"
            className="w-full input input-bordered rounded-lg input-sm sm:input-md"
            placeholder="Type a message..."
            value={text}
            onChange={(e) => setText(e.target.value)}
            ref={textInputRef}
          />
          <input
            type="file"
            accept="image/*"
            className="hidden"
            ref={fileInputRef}
            onChange={handleImageChange}
          />

          <button
            type="button"
            className={`hidden sm:flex btn btn-circle
                     ${imagePreview ? "text-emerald-500" : "text-zinc-400"}`}
            onClick={() => fileInputRef.current?.click()}
          >
            <Image size={20} />
          </button>

          <input
            type="file"
            className="hidden"
            ref={docInputRef}
            onChange={handleDocChange}
          />
          <button
            type="button"
            className="hidden sm:flex btn btn-circle text-zinc-400"
            onClick={() => docInputRef.current?.click()}
            title="Attach file"
          >
            <Paperclip size={20} />
          </button>

          <button
            type="button"
            className="hidden sm:flex btn btn-circle text-zinc-400"
            onClick={() => setShowEmoji((v) => !v)}
            title="Emoji"
          >
            <Smile size={20} />
          </button>
        </div>
        {showEmoji && (
          <div className="absolute bottom-14 right-0 z-40">
            <Picker
              data={data}
              onEmojiSelect={(e) => insertAtCursor(e.native)}
              previewPosition="none"
              navPosition="bottom"
              theme="auto"
            />
          </div>
        )}
        <button
          type="submit"
          className="btn btn-sm btn-circle"
          disabled={!text.trim() && !imagePreview}
        >
          <Send size={22} />
        </button>
      </form>
    </div>
  );
};
export default MessageInput;
