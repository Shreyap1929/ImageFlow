
import { useEffect, useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  FileImage,
  FolderOpen,
  Loader2,
  ShieldCheck,
  Trash2,
  UploadCloud,
} from 'lucide-react';

import { useImageFlow } from '../hooks/useImageFlow';
import { useDocumentTitle } from '../hooks/useDocumentTitle';
import { formatBytes, formatDimensions } from '../utils/formatters';
import {
  readImageDimensions,
  validateImageFile,
} from '../utils/fileValidation';

export function UploadPage() {
  useDocumentTitle('Upload Images');

  const { uploadImageServerless, isDemoMode } = useImageFlow();

  const fileInputRef = useRef(null);
  const inputId = useId();
  const progressId = useId();

  const [isDragActive, setIsDragActive] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [dimensions, setDimensions] = useState(null);

  const [validationError, setValidationError] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadSuccess, setUploadSuccess] = useState(null);
  const [uploadError, setUploadError] = useState(null);

  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  const clearSelection = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }

    setSelectedFile(null);
    setPreviewUrl(null);
    setDimensions(null);
    setProgress(0);
    setUploadError(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const handleIncomingFile = async (file) => {
    setValidationError(null);
    setUploadSuccess(null);
    setUploadError(null);

    const validation = validateImageFile(file);

    if (!validation.valid) {
      clearSelection();
      setValidationError(validation.error);
      return;
    }

    try {
      const dims = await readImageDimensions(file);

      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }

      const nextPreviewUrl = URL.createObjectURL(file);

      setSelectedFile(file);
      setPreviewUrl(nextPreviewUrl);
      setDimensions(dims);
      setProgress(0);
    } catch (err) {
      clearSelection();
      setValidationError(
        err?.message || 'Unable to read the selected image.'
      );
    }
  };

  const handleInputChange = (event) => {
    const file = event.target.files?.[0];

    if (file) {
      handleIncomingFile(file);
    }
  };

  const handleDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isUploading) {
      setIsDragActive(true);
    }
  };

  const handleDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (!isUploading && !isDragActive) {
      setIsDragActive(true);
    }
  };

  const handleDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();

    if (event.currentTarget.contains(event.relatedTarget)) {
      return;
    }

    setIsDragActive(false);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setIsDragActive(false);

    if (isUploading) return;

    const file = event.dataTransfer?.files?.[0];

    if (file) {
      handleIncomingFile(file);
    }
  };

  const openFilePicker = () => {
    if (!isUploading && fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  // Upload through API Gateway -> upload URL Lambda -> input S3
  const handleUpload = async () => {
    if (!selectedFile || isUploading) return;

    setIsUploading(true);
    setProgress(5);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const created = await uploadImageServerless(
        selectedFile,
        (pct) => setProgress(pct)
      );

      setProgress(100);
      setUploadSuccess(created);
      clearSelection();
    } catch (err) {
      setUploadError(
        err?.message || 'Upload failed. Please try again.'
      );
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div className="page-header-copy">
          <span className="page-kicker">Serverless Image Processing</span>

          <h1 className="page-title">Upload Images</h1>

          <p className="page-description">
            Select or drag an image file to validate it and upload it
            directly to your AWS serverless image-processing pipeline.
          </p>
        </div>

        <div className="page-actions">
          <Link to="/gallery" className="btn btn-secondary">
            <span>View Gallery</span>
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>

      <div className="upload-grid">
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '18px',
          }}
        >
          <input
            ref={fileInputRef}
            id={inputId}
            type="file"
            accept=".jpg,.jpeg,.png,image/jpeg,image/png"
            onChange={handleInputChange}
            className="visually-hidden"
          />

          <div
            className={`dropzone ${
              isDragActive ? 'is-drag-active' : ''
            }`}
            onDragEnter={handleDragEnter}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            onClick={openFilePicker}
            role="region"
            aria-label="Image dropzone"
          >
            <div className="dropzone-icon-ring" aria-hidden="true">
              <UploadCloud size={30} strokeWidth={2.2} />
            </div>

            <div>
              <h2 className="dropzone-title">
                {isDragActive
                  ? 'Release to preview image'
                  : 'Drag & drop your image here'}
              </h2>

              <p
                className="dropzone-subtitle"
                style={{ marginBlockStart: '6px' }}
              >
                Browse from your device. Image format and file size
                are validated before upload.
              </p>
            </div>

            <button
              type="button"
              className="btn btn-primary"
              disabled={isUploading}
              onClick={(event) => {
                event.stopPropagation();
                openFilePicker();
              }}
            >
              <FolderOpen size={17} aria-hidden="true" />
              <span>Browse Files</span>
            </button>

            <div className="dropzone-specs">
              <span className="spec-chip">JPG / JPEG / PNG</span>
              <span className="spec-chip">Max 10 MB</span>
              <span className="spec-chip">
                AWS Serverless Pipeline
              </span>
            </div>
          </div>

          {validationError && (
            <div
              className="feedback-banner feedback-banner--error"
              role="alert"
            >
              <AlertCircle
                size={19}
                style={{
                  flexShrink: 0,
                  marginBlockStart: '2px',
                }}
                aria-hidden="true"
              />

              <div className="feedback-banner-body">
                <span className="feedback-banner-title">
                  Invalid file selection
                </span>
                <span>{validationError}</span>
              </div>
            </div>
          )}

          {uploadError && (
            <div
              className="feedback-banner feedback-banner--error"
              role="alert"
            >
              <AlertCircle
                size={19}
                style={{
                  flexShrink: 0,
                  marginBlockStart: '2px',
                }}
                aria-hidden="true"
              />

              <div className="feedback-banner-body">
                <span className="feedback-banner-title">
                  Upload failed
                </span>
                <span>{uploadError}</span>
              </div>
            </div>
          )}

          {uploadSuccess && (
            <div
              className="feedback-banner feedback-banner--success"
              role="status"
              aria-live="polite"
            >
              <CheckCircle2
                size={20}
                style={{
                  flexShrink: 0,
                  marginBlockStart: '2px',
                }}
                aria-hidden="true"
              />

              <div className="feedback-banner-body">
                <span className="feedback-banner-title">
                  Image uploaded successfully: {uploadSuccess.filename}
                </span>

                <span>
                  The image has reached your input S3 bucket.
                  The S3 event is configured to invoke the image
                  processor Lambda. Processing still needs to be
                  verified in the output bucket.
                </span>

                <span style={{ fontSize: '0.82rem' }}>
                  S3 object key: {uploadSuccess.s3Key}
                </span>
              </div>
            </div>
          )}

          {selectedFile && previewUrl && (
            <section
              className="upload-preview-card"
              aria-label="Selected image preview"
            >
              <div className="upload-file-row">
                <div className="upload-file-details">
                  <span className="upload-file-name">
                    {selectedFile.name}
                  </span>

                  <span className="upload-file-meta tabular-nums">
                    {selectedFile.type === 'image/png' ? 'PNG' : 'JPEG'}
                    {' · '}
                    {formatBytes(selectedFile.size)}
                    {' · '}
                    {dimensions
                      ? formatDimensions(
                          dimensions.width,
                          dimensions.height
                        )
                      : 'Reading dimensions…'}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-danger-outline btn-sm"
                  onClick={clearSelection}
                  disabled={isUploading}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Remove</span>
                </button>
              </div>

              <div className="upload-preview-frame">
                <img
                  src={previewUrl}
                  alt={`Preview of ${selectedFile.name}`}
                  className="upload-preview-img"
                />
              </div>

              {isUploading && (
                <div
                  className="upload-progress-box"
                  role="status"
                  aria-live="polite"
                >
                  <div className="upload-progress-head">
                    <label
                      htmlFor={progressId}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '6px',
                      }}
                    >
                      <Loader2
                        size={15}
                        className="icon-spin"
                        aria-hidden="true"
                      />

                      <span>
                        {progress < 100
                          ? 'Uploading image to Amazon S3…'
                          : 'Upload complete. S3 will trigger Lambda…'}
                      </span>
                    </label>

                    <span className="tabular-nums">{progress}%</span>
                  </div>

                  <progress
                    id={progressId}
                    className="flow-progress"
                    max="100"
                    value={progress}
                  />
                </div>
              )}

              <div
                style={{
                  display: 'flex',
                  flexWrap: 'wrap',
                  gap: '10px',
                  justifyContent: 'flex-end',
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={openFilePicker}
                  disabled={isUploading}
                >
                  Change File
                </button>

                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={handleUpload}
                  disabled={isUploading}
                >
                  {isUploading ? (
                    <>
                      <Loader2
                        size={17}
                        className="icon-spin"
                        aria-hidden="true"
                      />
                      <span>Uploading…</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud size={17} aria-hidden="true" />
                      <span>Upload to AWS</span>
                    </>
                  )}
                </button>
              </div>
            </section>
          )}
        </div>

        <aside
          className="card upload-rules-card"
          aria-label="Upload guidelines"
        >
          <div>
            <h2 className="card-title">Serverless Workflow</h2>

            <p
              className="card-subtitle"
              style={{ marginBlockStart: '4px' }}
            >
              How AWS processes each uploaded image
            </p>
          </div>

          <ol className="pipeline-step-list">
            <li className="pipeline-step">
              <span className="pipeline-step-num">1</span>
              <div>
                <div className="pipeline-step-title">
                  React Upload
                </div>
                <p className="pipeline-step-copy">
                  React requests a temporary upload URL through
                  API Gateway and the upload URL Lambda.
                </p>
              </div>
            </li>

            <li className="pipeline-step">
              <span className="pipeline-step-num">2</span>
              <div>
                <div className="pipeline-step-title">
                  Amazon S3
                </div>
                <p className="pipeline-step-copy">
                  The original image is uploaded to the private
                  input S3 bucket.
                </p>
              </div>
            </li>

            <li className="pipeline-step">
              <span className="pipeline-step-num">3</span>
              <div>
                <div className="pipeline-step-title">
                  AWS Lambda
                </div>
                <p className="pipeline-step-copy">
                  An S3 upload event invokes Lambda to resize,
                  compress and rename the image.
                </p>
              </div>
            </li>

            <li className="pipeline-step">
              <span className="pipeline-step-num">4</span>
              <div>
                <div className="pipeline-step-title">
                  Output S3 and CloudFront
                </div>
                <p className="pipeline-step-copy">
                  The processed image is stored separately and
                  delivered through CloudFront once configured.
                </p>
              </div>
            </li>
          </ol>

          <div className="feedback-banner feedback-banner--info">
            <ShieldCheck
              size={18}
              style={{
                flexShrink: 0,
                marginBlockStart: '2px',
              }}
              aria-hidden="true"
            />

            <div className="feedback-banner-body">
              <span className="feedback-banner-title">
                AWS Serverless Upload
              </span>

              <span style={{ fontSize: '0.82rem' }}>
                {isDemoMode
                  ? 'The application is currently marked as Demo Mode for its existing Flask service. The Upload button on this page uses the separate AWS serverless upload API.'
                  : 'The Upload button uses the separate AWS serverless upload API. Your existing Flask service remains available for its other features.'}
              </span>
            </div>
          </div>

          {!selectedFile && (
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '12px',
                borderRadius: 'var(--radius-md)',
                backgroundColor: 'var(--color-bg-app)',
                fontSize: '0.82rem',
                color: 'var(--color-text-muted)',
              }}
            >
              <FileImage
                size={18}
                style={{
                  color: 'var(--color-plum-900)',
                  flexShrink: 0,
                }}
                aria-hidden="true"
              />

              <span>
                Select one JPG or PNG image to preview it before
                uploading to AWS.
              </span>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
