import { useEffect, useState, useMemo } from "react";
import { Table, Button, Input, Typography, Tag, Select, Avatar, Spin, Space } from "antd";
import { SearchOutlined, DownloadOutlined, TeamOutlined, UserOutlined } from "@ant-design/icons";
import { useToast } from "../../components/ToastContext";
import api from "../../utils/axiosConfig";

const { Title, Text } = Typography;
const { Option } = Select;

const CLASS_COLORS = { "10A1": "blue", "10A2": "geekblue", "11A1": "purple", "11A2": "violet", "12A1": "cyan" };

function MyStudents() {
  const [students, setStudents]       = useState([]);
  const [classes, setClasses]         = useState([]);
  const [loading, setLoading]         = useState(true);
  const [search, setSearch]           = useState("");
  const [classFilter, setClassFilter] = useState(null);
  const showToast = useToast();

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const classRes = await api.get("/teacher/classes");
        const teacherClasses = classRes.data?.data || [];
        const classNames = teacherClasses.map(c => c.className || c.class);
        setClasses(classNames);

        // Fetch students for all classes
        let allStudents = [];
        const promises = classNames.map(cName => api.get(`/teacher/classes/${cName}/students`).catch(() => null));
        const results = await Promise.all(promises);
        
        results.forEach(res => {
          if (res?.data?.data) {
            allStudents = [...allStudents, ...res.data.data];
          }
        });
        
        // Remove duplicates if a student is in multiple classes (rare but possible in bad data)
        const uniqueStudents = Array.from(new Map(allStudents.map(item => [item.studentId, item])).values());
        setStudents(uniqueStudents);
      } catch (err) {
        console.error(err);
        showToast("Failed to load students.", "error");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = useMemo(() =>
    students.filter(u => {
      const matchSearch = !search || 
        u.studentName?.toLowerCase().includes(search.toLowerCase()) || 
        u.studentId?.toLowerCase().includes(search.toLowerCase()) || 
        u.email?.toLowerCase().includes(search.toLowerCase());
      const matchClass = !classFilter || u.className === classFilter;
      return matchSearch && matchClass;
    }), [students, search, classFilter]
  );

  const exportCSV = () => {
    const rows = [["Student ID", "Full Name", "Class", "Gender", "Email", "Phone"]];
    filtered.forEach(s => {
      rows.push([s.studentId, s.studentName, s.className, s.gender, s.email, s.phone]);
    });
    const csv = rows.map(r => r.join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "my_students.csv"; a.click();
    URL.revokeObjectURL(url);
    showToast("Students exported to CSV.", "success");
  };

  const columns = [
    {
      title: "Student",
      dataIndex: "studentName",
      sorter: (a, b) => a.studentName?.localeCompare(b.studentName),
      render: (text, record) => (
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <Avatar style={{ background: "linear-gradient(135deg, #1E40AF, #6366F1)", fontWeight: 600, flexShrink: 0 }} icon={!text && <UserOutlined />}>
            {text?.charAt(0)?.toUpperCase()}
          </Avatar>
          <div>
            <div style={{ fontWeight: 600, color: "var(--color-text-primary)", fontSize: 14 }}>{text || "—"}</div>
            <div style={{ fontSize: 12, color: "var(--color-text-muted)" }}>ID: {record.studentId || "—"}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Class",
      dataIndex: "className",
      sorter: (a, b) => (a.className || "").localeCompare(b.className || ""),
      render: (text) => text
        ? <Tag color={CLASS_COLORS[text] || "blue"} style={{ fontWeight: 600, borderRadius: 6 }}>{text}</Tag>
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
      title: "Phone",
      dataIndex: "phone",
      render: (text) => <span style={{ color: "var(--color-text-secondary)", fontSize: 13 }}>{text || "—"}</span>,
    }
  ];

  if (loading) {
    return (
      <div style={{ display: "flex", alignItems: "center", justifyContent: "center", height: 400 }}>
        <Spin size="large" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <Title level={2} className="page-title">My Students</Title>
          <Text style={{ color: "var(--color-text-secondary)", fontSize: 14 }}>
            {students.length} students across your classes
          </Text>
        </div>
        <Button
          type="primary" icon={<DownloadOutlined />} size="large"
          onClick={exportCSV}
          style={{ borderRadius: 10, fontWeight: 600 }}
        >
          Export CSV
        </Button>
      </div>

      <div className="premium-card">
        {/* Toolbar */}
        <div style={{ padding: "16px 20px", borderBottom: "1px solid var(--color-border)", display: "flex", gap: 12, alignItems: "center" }}>
          <Input
            placeholder="Search by name, ID or email..."
            prefix={<SearchOutlined style={{ color: "#94A3B8" }} />}
            value={search}
            onChange={e => setSearch(e.target.value)}
            allowClear
            style={{ width: 300, borderRadius: 8 }}
          />
          <Select 
            placeholder="Filter by Class" 
            allowClear 
            style={{ width: 180 }} 
            value={classFilter} 
            onChange={v => setClassFilter(v)}
          >
            {classes.map(c => <Option key={c} value={c}>{c}</Option>)}
          </Select>
          <div style={{ flex: 1 }} />
          <Text style={{ color: "var(--color-text-muted)", fontSize: 13 }}>
            <TeamOutlined /> {filtered.length} results
          </Text>
        </div>

        <Table
          dataSource={filtered}
          rowKey="studentId"
          pagination={{ pageSize: 10, showSizeChanger: false, showTotal: (total) => `${total} students` }}
          scroll={{ y: 480 }}
          columns={columns}
          locale={{
            emptyText: (
              <div className="empty-state">
                <div className="empty-icon">👨‍🎓</div>
                <div className="empty-text">No students found</div>
                <div className="empty-sub">{search || classFilter ? "Try a different search or filter" : "You have no students yet"}</div>
              </div>
            )
          }}
          rowClassName="ant-table-row-hover"
        />
      </div>
    </div>
  );
}

export default MyStudents;
