import React, { useState, useEffect } from "react";
import { getTaxonomy, saveCategory, deleteCategory, resetTaxonomy } from "../api/taxonomyApi";
import CategoryBadge from "./CategoryBadge";

/**
 * TaxonomyManager Component
 * 
 * Manages user's category taxonomy with CRUD operations
 */
export default function TaxonomyManager() {
    const [taxonomy, setTaxonomy] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [editingCategory, setEditingCategory] = useState(null);
    const [showAddForm, setShowAddForm] = useState(false);
    const [formData, setFormData] = useState({
        id: "",
        name: "",
        description: "",
        keywords: "",
        color: "#3b82f6",
    });

    useEffect(() => {
        loadTaxonomy();
    }, []);

    const loadTaxonomy = async () => {
        setLoading(true);
        setError(null);

        try {
            const response = await getTaxonomy();
            if (response.success) {
                setTaxonomy(response.taxonomy);
            }
        } catch (err) {
            console.error("Error loading taxonomy:", err);
            setError("Failed to load taxonomy");
        } finally {
            setLoading(false);
        }
    };

    const handleSave = async () => {
        try {
            const keywordsArray = formData.keywords
                .split(",")
                .map((k) => k.trim())
                .filter(Boolean);

            const response = await saveCategory({
                id: formData.id || formData.name.toLowerCase().replace(/\s+/g, "-"),
                name: formData.name,
                description: formData.description,
                keywords: keywordsArray,
                color: formData.color,
            });

            if (response.success) {
                setTaxonomy(response.taxonomy);
                setShowAddForm(false);
                setEditingCategory(null);
                setFormData({
                    id: "",
                    name: "",
                    description: "",
                    keywords: "",
                    color: "#3b82f6",
                });
            }
        } catch (err) {
            console.error("Error saving category:", err);
            setError("Failed to save category");
        }
    };

    const handleEdit = (category) => {
        setEditingCategory(category.id);
        setFormData({
            id: category.id,
            name: category.name,
            description: category.description || "",
            keywords: (category.keywords || []).join(", "),
            color: category.color || "#3b82f6",
        });
        setShowAddForm(true);
    };

    const handleDelete = async (categoryId) => {
        if (!confirm("Are you sure? Documents in this category will be moved to Uncategorized.")) {
            return;
        }

        try {
            const response = await deleteCategory(categoryId);
            if (response.success) {
                await loadTaxonomy();
            }
        } catch (err) {
            console.error("Error deleting category:", err);
            setError("Failed to delete category");
        }
    };

    const handleReset = async () => {
        if (!confirm("Reset to default taxonomy? This will replace all your custom categories.")) {
            return;
        }

        try {
            const response = await resetTaxonomy();
            if (response.success) {
                setTaxonomy(response.taxonomy);
            }
        } catch (err) {
            console.error("Error resetting taxonomy:", err);
            setError("Failed to reset taxonomy");
        }
    };

    if (loading) {
        return (
            <div style={{ textAlign: "center", padding: "40px" }}>
                <div style={{ fontSize: "16px", color: "#6b7280" }}>Loading taxonomy...</div>
            </div>
        );
    }

    return (
        <div style={{ maxWidth: "800px", margin: "0 auto", padding: "20px" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "20px" }}>
                <h2 style={{ margin: 0 }}>📚 Manage Categories</h2>
                <div style={{ display: "flex", gap: "10px" }}>
                    <button
                        onClick={() => {
                            setShowAddForm(true);
                            setEditingCategory(null);
                            setFormData({
                                id: "",
                                name: "",
                                description: "",
                                keywords: "",
                                color: "#3b82f6",
                            });
                        }}
                        style={{
                            padding: "8px 16px",
                            background: "#3b82f6",
                            color: "white",
                            border: "none",
                            borderRadius: "6px",
                            fontSize: "14px",
                            fontWeight: "500",
                            cursor: "pointer",
                        }}
                    >
                        + Add Category
                    </button>
                    <button
                        onClick={handleReset}
                        style={{
                            padding: "8px 16px",
                            background: "#fff",
                            color: "#6b7280",
                            border: "1px solid #e5e7eb",
                            borderRadius: "6px",
                            fontSize: "14px",
                            fontWeight: "500",
                            cursor: "pointer",
                        }}
                    >
                        🔄 Reset to Default
                    </button>
                </div>
            </div>

            {error && (
                <div
                    style={{
                        padding: "12px",
                        background: "#fee2e2",
                        border: "1px solid #fecaca",
                        borderRadius: "8px",
                        color: "#dc2626",
                        marginBottom: "20px",
                    }}
                >
                    {error}
                </div>
            )}

            {/* Add/Edit Form */}
            {showAddForm && (
                <div
                    style={{
                        background: "#f9fafb",
                        border: "1px solid #e5e7eb",
                        borderRadius: "8px",
                        padding: "20px",
                        marginBottom: "20px",
                    }}
                >
                    <h3 style={{ margin: "0 0 16px 0" }}>
                        {editingCategory ? "Edit Category" : "New Category"}
                    </h3>

                    <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                                Name *
                            </label>
                            <input
                                type="text"
                                value={formData.name}
                                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                placeholder="e.g., Business"
                                style={{
                                    width: "100%",
                                    padding: "8px 12px",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                }}
                            />
                        </div>

                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                                Description
                            </label>
                            <textarea
                                value={formData.description}
                                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                placeholder="Brief description of this category"
                                rows={2}
                                style={{
                                    width: "100%",
                                    padding: "8px 12px",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    resize: "vertical",
                                }}
                            />
                        </div>

                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                                Keywords (comma-separated)
                            </label>
                            <input
                                type="text"
                                value={formData.keywords}
                                onChange={(e) => setFormData({ ...formData, keywords: e.target.value })}
                                placeholder="e.g., report, meeting, strategy"
                                style={{
                                    width: "100%",
                                    padding: "8px 12px",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                }}
                            />
                        </div>

                        <div>
                            <label style={{ display: "block", fontSize: "13px", fontWeight: "500", marginBottom: "4px" }}>
                                Color
                            </label>
                            <input
                                type="color"
                                value={formData.color}
                                onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                                style={{
                                    width: "60px",
                                    height: "36px",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "6px",
                                    cursor: "pointer",
                                }}
                            />
                        </div>

                        <div style={{ display: "flex", gap: "8px", marginTop: "8px" }}>
                            <button
                                onClick={handleSave}
                                disabled={!formData.name.trim()}
                                style={{
                                    flex: 1,
                                    padding: "10px",
                                    background: "#10b981",
                                    color: "white",
                                    border: "none",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    fontWeight: "500",
                                    cursor: formData.name.trim() ? "pointer" : "not-allowed",
                                    opacity: formData.name.trim() ? 1 : 0.5,
                                }}
                            >
                                {editingCategory ? "Update" : "Create"}
                            </button>
                            <button
                                onClick={() => {
                                    setShowAddForm(false);
                                    setEditingCategory(null);
                                }}
                                style={{
                                    flex: 1,
                                    padding: "10px",
                                    background: "#fff",
                                    color: "#6b7280",
                                    border: "1px solid #e5e7eb",
                                    borderRadius: "6px",
                                    fontSize: "14px",
                                    fontWeight: "500",
                                    cursor: "pointer",
                                }}
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Category List */}
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {taxonomy?.categories?.map((category) => (
                    <div
                        key={category.id}
                        style={{
                            background: "#fff",
                            border: "1px solid #e5e7eb",
                            borderRadius: "8px",
                            padding: "16px",
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "flex-start",
                        }}
                    >
                        <div style={{ flex: 1 }}>
                            <div style={{ marginBottom: "8px" }}>
                                <CategoryBadge category={category.name} color={category.color} size="large" />
                            </div>
                            {category.description && (
                                <p style={{ margin: "0 0 8px 0", fontSize: "13px", color: "#6b7280" }}>
                                    {category.description}
                                </p>
                            )}
                            {category.keywords && category.keywords.length > 0 && (
                                <div style={{ fontSize: "12px", color: "#9ca3af" }}>
                                    Keywords: {category.keywords.join(", ")}
                                </div>
                            )}
                        </div>

                        <div style={{ display: "flex", gap: "8px" }}>
                            <button
                                onClick={() => handleEdit(category)}
                                style={{
                                    padding: "6px 12px",
                                    background: "#fff",
                                    color: "#3b82f6",
                                    border: "1px solid #3b82f6",
                                    borderRadius: "6px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                }}
                            >
                                ✏️ Edit
                            </button>
                            <button
                                onClick={() => handleDelete(category.id)}
                                style={{
                                    padding: "6px 12px",
                                    background: "#fff",
                                    color: "#ef4444",
                                    border: "1px solid #ef4444",
                                    borderRadius: "6px",
                                    fontSize: "13px",
                                    cursor: "pointer",
                                }}
                            >
                                🗑️ Delete
                            </button>
                        </div>
                    </div>
                ))}
            </div>

            {taxonomy?.categories?.length === 0 && (
                <div style={{ textAlign: "center", padding: "40px", color: "#6b7280" }}>
                    No categories yet. Click "Add Category" to create one.
                </div>
            )}
        </div>
    );
}
