import { useEffect, useState, useMemo } from "react";
import { Table, Button, Modal, Input, Typography, Space, Tag, Avatar, Select } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, ExportOutlined, UserOutlined } from "@ant-design/icons";
import { useToast } from "../../components/ToastContext";
import api from "../../utils/axiosConfig";

const { Title, Text } = Typography;

const CLASS_COLORS = { "10A1": "blue", "10A2": "geekblue", "11A1": "purple", "11A2": "violet", "12A1": "cyan" };

function ManageStudents() {
  const [users, setUsers]           = useState([]);
  const [loading, setLoading]       = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving]         = useState(false);
  const [search, setSearch]         = useState("");
  const showToast = useToast();

  useEffect(() => { fetchUsers(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/students");
      setUsers(res.data.data.students || res.data.data);
    } catch (err) {
      console.error(err);
      showToast("Failed to load students.", "error");
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() =>
    users.filter(u =>
      !search ||
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.studentCode?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase()) ||
      u.className?.toLowerCase().includes(search.toLowerCase())
    ), [users, search]
  );

  const handleDelete = (_id) => {
    Modal.confirm({
      title: "Delete Student",
      content: "Are you sure you want to remove this student? This action cannot be undone.",
      okText: "Delete",
      okType: "danger",
      cancelText: "Cancel",
      centered: true,
      onOk: async () => {
        try {
          await api.delete(`/admin/students/${_id}`);
          setUsers(users.filter((u) => u._id !== _id));
          showToast("Student removed successfully.", "success");
        } catch {
          showToast("Failed to delete student.", "error");
        }
      },
    });
  };

  const handleSave = async () => {
    const studentName = editingUser.fullName || editingUser.name;
    if (!studentName?.trim()) {
      showToast("Student name is required.", "warning");
      return;
    }
    setSaving(true);
    try {
      if (editingUser._id) {
        await api.put(`/admin/students/${editingUser._id}`, editingUser);
        setUsers(users.map((u) => u._id === editingUser._id ? editingUser : u));
        showToast("Student details saved.", "success");
      } else {
        const res = await api.post("/admin/students", editingUser);
        setUsers([...users, res.data.data]);
        showToast("New student added successfully.", "success");
      }
      setEditingUser(null);
    } catch {
      showToast("Failed to save student.", "error");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Student",
      dataIndex: "fullName",
      sorter: (a, b) => a.fullName?.localeCompare(b.fullName),
      render: (text, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar style={{ background: "linear-gradient(135deg, #1E40AF, #6366F1)", fontWeight: 600, flexShrink: 0 }}>
            {text?.charAt(0)?.toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600, color: "var(--color-text-primary)", fontSize: 14 }}>{text || "—"}</div>
            <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>ID: {record.studentCode || "—"} • {record.email || "No email"}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Class",
      dataIndex: "className",
      sorter: (a, b) => (a.className || "").localeCompare(b.className || ""),
      filters: [...new Set(users.map(u => u.className).filter(Boolean))].map(c => ({ text: c, value: c })),
      onFilter: (val, rec) => rec.className === val,
      render: (text) => text
        ? <Tag color={CLASS_COLORS[text] || "default"} style={{ fontWeight: 600, borderRadius: 6 }}>{text}</Tag>
        : <span style={{ color: "var(--color-text-muted)" }}>—</span>,
    },
    {
      title: "Gender",
      dataIndex: "gender",
      render: (t) => t ? <Tag color={t === "Male" || t === "Nam" ? "blue" : "pink"}>{t}</Tag> : <span style={{ color: "var(--color-text-muted)" }}>—</span>,
    },
    {
      title: "Email",
      dataIndex: "email",
      render: (text) => <span style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>{text || "—"}</span>,
    },
    {
      title: "Status",
      key: "status",
      render: () => (
        <Tag style={{
          background: "var(--color-success-bg)", color: "#15803D",
          border: "1px solid #BBF7D0", borderRadius: 20, fontWeight: 600, fontSize: 12
        }}>
          ✓ Active
        </Tag>
      ),
    },
    {
      title: "Actions",
      align: "right",
      render: (_, record) => (
        <Space>
          <Button
            type="text" size="small" icon={<EditOutlined />}
            onClick={() => setEditingUser(record)}
            style={{ color: "var(--color-primary)", fontWeight: 500 }}
          >Edit</Button>
          <Button
            type="text" size="small" danger icon={<DeleteOutlined />}
            onClick={() => handleDelete(record._id)}
          >Delete</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">Manage Students</Title>
          <Text style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>
            {users.length} students total
          </Text>
        </div>
        <Button
          type="primary" icon={<PlusOutlined />} size="large"
          onClick={() => setEditingUser({ fullName: "", className: "", email: "", gender: "Male" })}
          style={{ borderRadius: 10, fontWeight: 600 }}
        >
          Add Student
        </Button>
      </div>

      <div className="premium-card">
        {/* Toolbar */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--color-border)", display: "flex", gap: 12, alignItems: "center" }}>
          <Input
            placeholder="Search by name, class or email..."
            prefix={<SearchOutlined style={{ color: "#94A3B8" }} />}
            value={search}
            onChange={e => setSearch(e.target.value)}
            allowClear
            style={{ width: 300, borderRadius: 8 }}
          />
          <div style={{ flex: 1 }} />
          <Button icon={<ExportOutlined />} style={{ borderRadius: 8 }}>Export</Button>
        </div>

        <Table
          dataSource={filtered}
          rowKey="_id"
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total) => `${total} students` }}
          scroll={{ y: 480 }}
          columns={columns}
          locale={{
            emptyText: (
              <div className="empty-state">
                <div className="empty-icon">👨‍🎓</div>
                <div className="empty-text">No students found</div>
                <div className="empty-sub">{search ? "Try a different search term" : "Add your first student to get started"}</div>
              </div>
            )
          }}
          rowClassName="ant-table-row-hover"
        />
      </div>

      {/* Modal */}
      <Modal
        open={!!editingUser}
        onCancel={() => setEditingUser(null)}
        onOk={handleSave}
        confirmLoading={saving}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, background: "#EFF6FF", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "var(--color-primary)" }}>
              <UserOutlined />
            </div>
            {editingUser?._id ? "Edit Student" : "Add New Student"}
          </div>
        }
        okText={saving ? "Saving..." : editingUser?._id ? "Save Changes" : "Add Student"}
        centered
        width={480}
      >
        {editingUser && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
            {[
              { label: "Full Name", key: "fullName", placeholder: "e.g. Nguyen Van A" },
              { label: "Class", key: "className", placeholder: "e.g. 10A1" },
              { label: "Email", key: "email", placeholder: "e.g. student@akademi.edu" },
              { label: "Gender", key: "gender", type: "select", options: ["Male", "Female"] },
            ].map(({ label, key, placeholder, type, options }) => (
              <div key={key}>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 600, fontSize: 13, color: "var(--color-text-primary)" }}>{label}</label>
                {type === "select" ? (
                  <Select
                    size="large"
                    style={{ width: '100%' }}
                    placeholder="Select Gender"
                    value={editingUser[key] || "Male"}
                    onChange={(val) => setEditingUser({ ...editingUser, [key]: val })}
                  >
                    {options.map(opt => <Option key={opt} value={opt}>{opt}</Option>)}
                  </Select>
                ) : (
                  <Input
                    placeholder={placeholder}
                    value={editingUser[key] || (key === 'fullName' ? editingUser.name : (key === 'className' ? editingUser.class : ''))}
                    onChange={(e) => setEditingUser({ ...editingUser, [key]: e.target.value })}
                    size="large"
                  />
                )}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}

// eslint-disable-next-line no-unused-vars
function UserOutlined2() { return <UserOutlined />; }

export default ManageStudents;