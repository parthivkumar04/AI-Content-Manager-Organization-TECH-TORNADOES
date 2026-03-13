import React from "react";
import TaxonomyManager from "../components/TaxonomyManager";

/**
 * TaxonomyManagement Page
 * 
 * Dedicated page for managing document categories
 */
export default function TaxonomyManagement() {
    return (
        <div style={{ padding: "20px", maxWidth: "1200px", margin: "0 auto" }}>
            <TaxonomyManager />
        </div>
    );
}
