import { useEffect, useState } from "react";
import { axiosInstance } from "../lib/axios";
import toast from "react-hot-toast";

const AdminPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busyIds, setBusyIds] = useState({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await axiosInstance.get("/admin/users");
      setUsers(res.data);
    } catch (e) {
      toast.error(e.response?.data?.message || "Failed to load users");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const toggleBlock = async (id) => {
    setBusyIds((m) => ({ ...m, [id]: true }));
    try {
      const res = await axiosInstance.patch(`/admin/users/${id}/block`);
      setUsers((list) =>
        list.map((u) => (u._id === id ? { ...u, isBlocked: res.data.isBlocked } : u))
      );
      toast.success(res.data.isBlocked ? "User blocked" : "User unblocked");
    } catch (e) {
      toast.error(e.response?.data?.message || "Action failed");
    } finally {
      setBusyIds((m) => ({ ...m, [id]: false }));
    }
  };

  if (loading) {
    return (
      <div className="h-screen pt-20 flex items-center justify-center">Loading users…</div>
    );
  }

  return (
    <div className="h-screen pt-20">
      <div className="container mx-auto px-4 max-w-5xl">
        <div className="flex items-center justify-between mb-4">
          <h1 className="text-2xl font-semibold">Admin</h1>
          <button className="btn btn-sm" onClick={load}>Refresh</button>
        </div>

        <div className="overflow-x-auto bg-base-200 rounded-lg border border-base-300">
          <table className="table">
            <thead>
              <tr>
                <th>Profile</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u._id}>
                  <td>
                    <div className="avatar">
                      <div className="w-8 h-8 rounded-full">
                        <img src={u.profilePic || "/avatar.png"} alt={u.fullName} />
                      </div>
                    </div>
                  </td>
                  <td>{u.fullName}</td>
                  <td className="break-all">{u.email}</td>
                  <td>{u.isAdmin ? "Admin" : "User"}</td>
                  <td>{u.isBlocked ? <span className="text-red-500">Blocked</span> : "Active"}</td>
                  <td>
                    <button
                      className={`btn btn-sm ${u.isBlocked ? "btn-success" : "btn-error"}`}
                      onClick={() => toggleBlock(u._id)}
                      disabled={!!busyIds[u._id]}
                    >
                      {u.isBlocked ? "Unblock" : "Block"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminPage;
