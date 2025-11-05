import { create } from "zustand";
import toast from "react-hot-toast";
import { axiosInstance } from "../lib/axios";
import { useAuthStore } from "./useAuthStore";

export const useChatStore = create((set, get) => ({
  messages: [],
  users: [],
  selectedUser: null,
  isUsersLoading: false,
  isMessagesLoading: false,

  getUsers: async () => {
    set({ isUsersLoading: true });
    try {
      const res = await axiosInstance.get("/messages/users");
      set({ users: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isUsersLoading: false });
    }
  },

  // Send a file attachment via FormData to the backend
  sendFile: async (file) => {
    const { selectedUser, messages, users } = get();
    if (!selectedUser || !file) return;
    try {
      const form = new FormData();
      form.append("file", file);
      const res = await axiosInstance.post(`/messages/send-file/${selectedUser._id}`, form, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      set({ messages: [...messages, res.data] });

      // Move user to top
      const idx = users.findIndex((u) => u._id === selectedUser._id);
      if (idx > 0) {
        const newUsers = [...users];
        const [u] = newUsers.splice(idx, 1);
        set({ users: [u, ...newUsers] });
      }
    } catch (error) {
      toast.error(error.response?.data?.error || "Failed to send file");
    }
  },

  getMessages: async (userId) => {
    set({ isMessagesLoading: true });
    try {
      const res = await axiosInstance.get(`/messages/${userId}`);
      set({ messages: res.data });
    } catch (error) {
      toast.error(error.response.data.message);
    } finally {
      set({ isMessagesLoading: false });
    }
  },
  sendMessage: async (messageData) => {
    const { selectedUser, messages, users } = get();
    try {
      const res = await axiosInstance.post(`/messages/send/${selectedUser._id}`, messageData);
      set({ messages: [...messages, res.data] });

      // Move the selected user to the top of the list (WhatsApp-like behavior)
      const idx = users.findIndex((u) => u._id === selectedUser._id);
      if (idx > 0) {
        const newUsers = [...users];
        const [u] = newUsers.splice(idx, 1);
        set({ users: [u, ...newUsers] });
      }
    } catch (error) {
      toast.error(error.response.data.message);
    }
  },

  subscribeToMessages: () => {
    const { selectedUser } = get();
    if (!selectedUser) return;

    const socket = useAuthStore.getState().socket;

    socket.on("newMessage", (newMessage) => {
      // If the message is from the currently selected user, append to messages
      const isFromSelected = newMessage.senderId === selectedUser._id;
      if (isFromSelected) {
        set({ messages: [...get().messages, newMessage] });
      }

      // Always move the sender to the top of the users list
      const users = get().users;
      const idx = users.findIndex((u) => u._id === newMessage.senderId);
      if (idx > 0) {
        const newUsers = [...users];
        const [u] = newUsers.splice(idx, 1);
        set({ users: [u, ...newUsers] });
      }
    });
  },

  // Realtime profile updates: update users and selectedUser when profile changes
  handleProfileUpdated: (payload) => {
    const { userId, profilePic, fullName } = payload;
    const { users, selectedUser } = get();

    const idx = users.findIndex((u) => u._id === userId);
    if (idx !== -1) {
      const newUsers = [...users];
      newUsers[idx] = { ...newUsers[idx], profilePic, fullName };
      set({ users: newUsers });
    }

    if (selectedUser?._id === userId) {
      set({ selectedUser: { ...selectedUser, profilePic, fullName } });
    }
  },

  subscribeToProfileUpdates: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    const handler = (data) => get().handleProfileUpdated(data);
    socket.on("profileUpdated", handler);
  },
  unsubscribeProfileUpdates: () => {
    const socket = useAuthStore.getState().socket;
    if (!socket) return;
    socket.off("profileUpdated");
  },

  unsubscribeFromMessages: () => {
    const socket = useAuthStore.getState().socket;
    socket.off("newMessage");
  },

  setSelectedUser: (selectedUser) => set({ selectedUser }),
}));
