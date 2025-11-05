import User from "../models/user.model.js";

export const listUsers = async (req, res) => {
  try {
    const users = await User.find({}, "fullName email isBlocked isAdmin createdAt profilePic").sort({ createdAt: -1 });
    res.json(users);
  } catch (e) {
    console.log("Error listing users:", e.message);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const toggleBlockUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (user._id.equals(req.user._id)) {
      return res.status(400).json({ message: "You cannot block/unblock yourself" });
    }

    user.isBlocked = !user.isBlocked;
    await user.save();
    res.json({ _id: user._id, isBlocked: user.isBlocked });
  } catch (e) {
    console.log("Error toggling block:", e.message);
    res.status(500).json({ message: "Internal server error" });
  }
};
