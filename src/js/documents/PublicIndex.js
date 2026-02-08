import React, { useEffect, useState } from "react";
import Loader from "../commons/Loader";
import Pagination from "../Pagination";
import { listPublicDocuments } from "../services/DocumentsService";

const DEFAULT_DOCUMENT_TYPES = [
  "national_budget",
  "agency_budget",
  "project_program",
  "procurement_notice",
  "audit_report",
  "development_plan",
  "local_budget",
  "legislation_budget_related",
  "circular_guideline",
  "performance_report"
];

const formatSize = (sizeBytes) => {
  if (sizeBytes === null || sizeBytes === undefined) {
    return "-";
  }
  const kb = 1024;
  const mb = kb * 1024;
  if (sizeBytes >= mb) {
    return `${(sizeBytes / mb).toFixed(1)} MB`;
  }
  if (sizeBytes >= kb) {
    return `${(sizeBytes / kb).toFixed(1)} KB`;
  }
  return `${sizeBytes} B`;
}

export default PublicDocumentsIndex = () => {
  const [documents, setDocuments] = useState([]);
  const [query, setQuery] = useState("");
  const [documentType, setDocumentType] = useState("");
  const [documentTypeOptions, setDocumentTypeOptions] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [isConfigLoading, setIsConfigLoading] = useState(true);

  const fetchDocuments = () => {
    setIsLoading(true);

    listPublicDocuments({
      page: currentPage,
      perPage: 20,
      query: query,
      documentType: documentType,
    }).then((payload) => {
      setDocuments(payload.data.records || []);
      setCurrentPage(payload.data.current_page || currentPage);
      setTotalPages(payload.data.total_pages || 1);
    }).catch((payload) => {
      console.log("Failed to load public documents");
      console.log(payload.response);
      setDocuments([]);
      setTotalPages(1);
    }).finally(() => {
      setIsLoading(false);
    });
  }

  useEffect(() => {
    const loadConfig = async () => {
      try {
        const response = await fetch("/document_types.json");
        if (!response.ok) {
          throw new Error("Config not found");
        }
        const data = await response.json();
        const types = Array.isArray(data)
          ? data
          : Array.isArray(data?.document_types)
            ? data.document_types
            : DEFAULT_DOCUMENT_TYPES;
        setDocumentTypeOptions(types);
      } catch (err) {
        setDocumentTypeOptions(DEFAULT_DOCUMENT_TYPES);
      } finally {
        setIsConfigLoading(false);
      }
    };

    loadConfig();
  }, []);

  useEffect(() => {
    if (!isConfigLoading) {
      fetchDocuments();
    }
  }, [currentPage, query, documentType, isConfigLoading]);

  return (
    <div className="container py-5">
      <div className="mb-4">
        <h1 className="h3 mb-2">Public Documents</h1>
        <p className="text-muted mb-0">
          Browse and download the latest uploaded documents.
        </p>
      </div>

      <div className="card shadow-sm">
        <div className="card-body">
          <div className="row g-3 mb-3">
            <div className="col-12 col-md-8">
              <input
                className="form-control"
                placeholder="Search by document name"
                value={query}
                onChange={(event) => {
                  setQuery(event.target.value);
                  setCurrentPage(1);
                }}
              />
            </div>
            <div className="col-12 col-md-4">
              <select
                className="form-control"
                value={documentType}
                onChange={(event) => {
                  setDocumentType(event.target.value);
                  setCurrentPage(1);
                }}
                disabled={isConfigLoading}
              >
                <option value="">All document types</option>
                {documentTypeOptions.map((type) => (
                  <option key={`doc-type-${type}`} value={type}>
                    {type}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {isLoading && <Loader/>}

          {!isLoading &&
            <div className="table-responsive">
              <table className="table table-striped align-middle">
                <thead>
                  <tr>
                    <th scope="col">Name</th>
                    <th scope="col">Type</th>
                    <th scope="col">Vectorized</th>
                    <th scope="col">Description</th>
                    <th scope="col">Size</th>
                    <th scope="col" className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {documents.length === 0 &&
                    <tr>
                      <td colSpan="6" className="text-center text-muted">
                        No documents found.
                      </td>
                    </tr>
                  }
                  {documents.map((document) => (
                    <tr key={`public-document-${document.id}`}>
                      <td>{document.name}</td>
                      <td>{document.document_type || "-"}</td>
                      <td>
                        {document.has_embeddings
                          ? <span className="badge bg-success">Yes</span>
                          : <span className="badge bg-secondary">No</span>
                        }
                      </td>
                      <td className="text-muted">{document.description || "-"}</td>
                      <td>{formatSize(document.size_bytes)}</td>
                      <td className="text-end">
                        {document.download_url
                          ? (
                            <a
                              className="btn btn-sm btn-primary"
                              href={document.download_url}
                              target="_blank"
                              rel="noreferrer"
                            >
                              Download
                            </a>
                          )
                          : (
                            <button
                              className="btn btn-sm btn-outline-secondary"
                              disabled
                            >
                              Unavailable
                            </button>
                          )
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          }
        </div>
        <div className="card-footer bg-white">
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            handlePrevious={() => {
              if (currentPage > 1) {
                setCurrentPage(currentPage - 1);
              }
            }}
            handlePageClick={(page) => {
              setCurrentPage(page);
            }}
            handleNext={() => {
              if (currentPage < totalPages) {
                setCurrentPage(currentPage + 1);
              }
            }}
          />
        </div>
      </div>
    </div>
  );
}
