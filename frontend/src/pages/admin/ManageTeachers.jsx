import { useEffect, useState, useMemo } from "react";
import { Table, Button, Modal, Input, Select, Typography, Space, Tag, Avatar } from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined, SearchOutlined, TeamOutlined } from "@ant-design/icons";
import { useToast } from "../../components/ToastContext";
import api from "../../utils/axiosConfig";

const { Title, Text } = Typography;
const { Option } = Select;

const SUBJECT_COLORS = { Math: "blue", English: "green", Physics: "purple", Chemistry: "orange", History: "red", Literature: "cyan", Biology: "lime" };

function ManageTeachers() {
  const [users, setUsers]             = useState([]);
  const [loading, setLoading]         = useState(true);
  const [editingUser, setEditingUser] = useState(null);
  const [saving, setSaving]           = useState(false);
  const [search, setSearch]           = useState("");
  const [subjects, setSubjects]       = useState([]);
  const showToast = useToast();

  useEffect(() => { fetchUsers(); fetchSubjects(); }, []);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await api.get("/admin/teachers");
      setUsers(res.data.data.teachers || res.data.data);
    } catch {
      showToast("Failed to load teachers.", "error");
    } finally {
      setLoading(false);
    }
  };

  const fetchSubjects = async () => {
    try {
      const res = await api.get("/admin/subjects");
      setSubjects(res.data.data?.subjects || res.data.data || []);
    } catch {
      console.error("Failed to load subjects");
    }
  };

  const filtered = useMemo(() =>
    users.filter(u =>
      !search ||
      u.fullName?.toLowerCase().includes(search.toLowerCase()) ||
      u.specialization?.toLowerCase().includes(search.toLowerCase()) ||
      u.email?.toLowerCase().includes(search.toLowerCase())
    ), [users, search]
  );

  const handleDelete = (_id) => {
    Modal.confirm({
      title: "Remove Teacher",
      content: "Are you sure you want to remove this teacher from the system?",
      okText: "Remove", okType: "danger", cancelText: "Cancel", centered: true,
      onOk: async () => {
        try {
          await api.delete(`/admin/teachers/${_id}`);
          setUsers(users.filter(u => u._id !== _id));
          showToast("Teacher removed successfully.", "success");
        } catch {
          showToast("Failed to remove teacher.", "error");
        }
      },
    });
  };

  const handleSave = async () => {
    if (!editingUser.fullName?.trim()) { showToast("Name is required.", "warning"); return; }
    if (!editingUser.specialization?.trim()) { showToast("Specialization is required.", "warning"); return; }
    setSaving(true);
    try {
      if (editingUser._id) {
        await api.put(`/admin/teachers/${editingUser._id}`, editingUser);
        setUsers(users.map(u => u._id === editingUser._id ? { ...u, ...editingUser } : u));
        showToast("Teacher details updated.", "success");
      } else {
        if (!editingUser.teacherId) editingUser.teacherId = `T${Math.floor(Math.random() * 10000)}`;
        const res = await api.post("/admin/teachers", editingUser);
        setUsers([...users, res.data.data]);
        showToast("New teacher added.", "success");
      }
      setEditingUser(null);
    } catch {
      showToast("Failed to save teacher.", "error");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Teacher",
      dataIndex: "fullName",
      sorter: (a, b) => a.fullName?.localeCompare(b.fullName),
      render: (text, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar style={{ background: "linear-gradient(135deg, #10B981, #059669)", fontWeight: 600 }}>
            {text?.charAt(0)?.toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600, fontSize: 14 }}>{text || "—"}</div>
            <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>{record.teacherCode || record.email || "—"}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Specialization",
      dataIndex: "specialization",
      sorter: (a, b) => (a.specialization || "").localeCompare(b.specialization || ""),
      filters: [...new Set(users.map(u => u.specialization).filter(Boolean))].map(s => ({ text: s, value: s })),
      onFilter: (val, rec) => rec.specialization === val,
      render: (text) => text
        ? <Tag color={SUBJECT_COLORS[text] || "default"} style={{ fontWeight: 600, borderRadius: 6 }}>{text}</Tag>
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
      render: (t) => <span style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>{t || "—"}</span>,
    },
    {
      title: "Status",
      render: () => (
        <Tag style={{ background: "var(--color-success-bg)", color: "#15803D", border: "1px solid #BBF7D0", borderRadius: 20, fontWeight: 600 }}>
          ✓ Active
        </Tag>
      ),
    },
    {
      title: "Actions", align: "right",
      render: (_, record) => (
        <Space>
          <Button type="text" size="small" icon={<EditOutlined />} style={{ color: "var(--color-primary)", fontWeight: 500 }} onClick={() => setEditingUser({ ...record })}>Edit</Button>
          <Button type="text" size="small" danger icon={<DeleteOutlined />} onClick={() => handleDelete(record._id)}>Remove</Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">Manage Teachers</Title>
          <Text style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>{users.length} teachers registered</Text>
        </div>
        <Button type="primary" icon={<PlusOutlined />} size="large"
          onClick={() => setEditingUser({ fullName: "", specialization: "", email: "", teacherId: "", gender: "Male" })}
          style={{ borderRadius: 10, fontWeight: 600 }}>
          Add Teacher
        </Button>
      </div>

      <div className="premium-card">
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--color-border)", display: "flex", gap: 12 }}>
          <Input placeholder="Search by name, subject or email..." prefix={<SearchOutlined style={{ color: "#94A3B8" }} />}
            value={search} onChange={e => setSearch(e.target.value)} allowClear style={{ width: 320, borderRadius: 8 }} />
        </div>
        <Table
          dataSource={filtered} rowKey="_id" loading={loading}
          pagination={{ pageSize: 10, showTotal: (t) => `${t} teachers` }}
          scroll={{ y: 480 }} columns={columns}
          locale={{ emptyText: (
            <div className="empty-state">
              <div className="empty-icon">👩‍🏫</div>
              <div className="empty-text">No teachers found</div>
              <div className="empty-sub">{search ? "Try a different search" : "Add your first teacher"}</div>
            </div>
          )}}
        />
      </div>

      <Modal open={!!editingUser} onCancel={() => setEditingUser(null)} onOk={handleSave} confirmLoading={saving}
        title={
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <div style={{ width: 32, height: 32, background: "#F0FDF4", borderRadius: 8, display: "flex", alignItems: "center", justifyContent: "center", color: "#10B981" }}>
              <TeamOutlined />
            </div>
            {editingUser?._id ? "Edit Teacher" : "Add New Teacher"}
          </div>
        }
        okText={saving ? "Saving..." : editingUser?._id ? "Save Changes" : "Add Teacher"} centered width={480}
      >
        {editingUser && (
          <div style={{ display: "flex", flexDirection: "column", gap: 16, marginTop: 20 }}>
            {[
              { label: "Teacher ID", key: "teacherId", placeholder: "e.g. GV001" },
              { label: "Full Name", key: "fullName", placeholder: "e.g. Nguyen Thi B" },
              { label: "Email", key: "email", placeholder: "e.g. teacher@akademi.edu" },
              { label: "Phone", key: "phone", placeholder: "e.g. 0901234567" },
              { label: "Gender", key: "gender", type: "select", options: ["Male", "Female"] },
            ].map(({ label, key, placeholder, type, options }) => (
              <div key={key}>
                <label style={{ display: "block", marginBottom: 6, fontWeight: 600, fontSize: 13 }}>{label}</label>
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
                  <Input size="large" placeholder={placeholder} value={editingUser[key] || ""} onChange={e => setEditingUser({ ...editingUser, [key]: e.target.value })} />
                )}
              </div>
            ))}

            {/* Specialization dropdown — linked to Subject list */}
            <div>
              <label style={{ display: "block", marginBottom: 6, fontWeight: 600, fontSize: 13 }}>
                Specialization (Subject Teaching) <span style={{ color: "#EF4444" }}>*</span>
              </label>
              <Select
                size="large"
                style={{ width: "100%" }}
                placeholder="Select subject this teacher teaches"
                value={editingUser.specialization || undefined}
                onChange={v => setEditingUser({ ...editingUser, specialization: v })}
                showSearch
                optionFilterProp="children"
              >
                {subjects.length > 0
                  ? subjects.map(s => (
                      <Option key={s._id} value={s.subjectName || s.subjectCode}>
                        {s.subjectName} {s.subjectCode ? `(${s.subjectCode})` : ""}
                      </Option>
                    ))
                  : ["Math", "English", "Physics", "Chemistry", "History", "Literature", "Biology", "Geography", "Informatics"].map(name => (
                      <Option key={name} value={name}>{name}</Option>
                    ))
                }
              </Select>
              <div style={{ fontSize: 12, color: "var(--color-text-muted)", marginTop: 4 }}>
                This determines which subject this teacher can manage scores for.
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default ManageTeachers;