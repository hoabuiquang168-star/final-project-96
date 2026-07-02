import { useEffect, useState } from "react";
import { Table, Button, Modal, Input, Select, message } from "antd";
const { Option } = Select;
import api from "../../utils/axiosConfig";

function ManageMaterials() {
  const [materials, setMaterials] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingItem, setEditingItem] = useState(null);
  const [classes, setClasses] = useState([]);



  useEffect(() => {
    fetchMaterials();
  }, []);

  const fetchMaterials = async () => {
    try {
      const classRes = await api.get("/teacher/classes");
      if (classRes.data && classRes.data.data) {
          setClasses(classRes.data.data.map(c => c.className || c.class));
      }
      const res = await api.get("/materials");
      setMaterials(res.data.data);
    } catch (err) {
      console.error(err);
      message.error("Failed to load materials");
    } finally {
      setLoading(false);
    }
  };

  const handleAdd = async () => {
    try {
      if (!editingItem.className) {
        message.error("Please select a class");
        return;
      }
      const res = await api.post("/materials/upload", editingItem);
      setMaterials([res.data.data, ...materials]);
      setEditingItem(null);
      message.success("Material added successfully");
    } catch (err) {
      console.error(err);
      message.error("Failed to add material");
    }
  };

  const handleUpdate = async () => {
    try {
      await api.put(`/materials/${editingItem._id}`, editingItem);

      const updatedList = materials.map((item) =>
        item._id === editingItem._id ? editingItem : item
      );

      setMaterials(updatedList);
      setEditingItem(null);
      message.success("Material updated");
    } catch (err) {
      console.error(err);
      message.error("Failed to update material");
    }
  };

  const handleDelete = async (_id) => {
    try {
      if (!window.confirm("Are you sure you want to delete this material?"))
        return;

      await api.delete(`/materials/${_id}`);
      setMaterials(materials.filter((item) => item._id !== _id));
      message.success("Material deleted");
    } catch (err) {
      console.error(err);
      message.error("Failed to delete material");
    }
  };

  if (loading) return <p>Loading...</p>;

  return (
    <div style={{ padding: 24 }}>
      <h2 className="section-title">Manage Materials</h2>

      <div
        style={{
          background: "#fff",
          padding: 24,
          borderRadius: 12,
          boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
        }}
      >
        <Button
          type="primary"
          style={{
            marginBottom: 16,
            backgroundColor: "#20c997",
            borderColor: "#20c997",
          }}
          onClick={() =>
            setEditingItem({
              title: "",
              description: "",
              fileUrl: "",
              className: classes.length > 0 ? classes[0] : ""
            })
          }
        >
          Add Material
        </Button>

        <Table
          dataSource={materials}
          rowKey="_id"
          columns={[
            { title: "Class", render: (_, record) => record.classId?.className || record.className },
            { title: "Title", dataIndex: "title" },
            { title: "Description", dataIndex: "description" },
            { title: "File URL", dataIndex: "fileUrl" },
            {
              title: "Actions",
              render: (_, record) => (
                <>
                  <Button
                    style={{ color: "#20c997", borderColor: "#20c997" }}
                    onClick={() => setEditingItem(record)}
                  >
                    Edit
                  </Button>
                  <Button
                    danger
                    style={{ marginLeft: 8 }}
                    onClick={() => handleDelete(record._id)}
                  >
                    Delete
                  </Button>
                </>
              ),
            },
          ]}
        />

        <Modal
          open={!!editingItem}
          onCancel={() => setEditingItem(null)}
          onOk={() => {
            if (editingItem._id) {
              handleUpdate();
            } else {
              handleAdd();
            }
          }}
          title={editingItem?._id ? "Edit Material" : "Add Material"}
        >
          {editingItem && (
            <>
              <Select
                placeholder="Select Class"
                value={editingItem.className}
                onChange={(v) => setEditingItem({ ...editingItem, className: v })}
                style={{ width: "100%", marginBottom: 8 }}
              >
                {classes.map(c => <Option key={c} value={c}>{c}</Option>)}
              </Select>
              <Input
                placeholder="Title"
                value={editingItem.title || ""}
                onChange={(e) =>
                  setEditingItem({ ...editingItem, title: e.target.value })
                }
                style={{ marginBottom: 8 }}
              />

              <Input
                placeholder="Description"
                value={editingItem.description || ""}
                onChange={(e) =>
                  setEditingItem({
                    ...editingItem,
                    description: e.target.value,
                  })
                }
                style={{ marginBottom: 8 }}
              />

              <Input
                placeholder="File URL"
                value={editingItem.fileUrl || ""}
                onChange={(e) =>
                  setEditingItem({
                    ...editingItem,
                    fileUrl: e.target.value,
                  })
                }
              />
            </>
          )}
        </Modal>
      </div>
    </div>
  );
}

export default ManageMaterials;