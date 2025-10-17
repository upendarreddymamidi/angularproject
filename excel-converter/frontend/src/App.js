import React, { useState } from 'react';
import axios from 'axios';
import './App.css';

function App() {
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedFile, setUploadedFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isConverting, setIsConverting] = useState(false);
  const [convertedFile, setConvertedFile] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);

  const handleFileSelect = (event) => {
    const file = event.target.files[0];
    if (file && (file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' || 
                 file.type === 'application/vnd.ms-excel')) {
      setSelectedFile(file);
      setError(null);
    } else {
      setError('Please select a valid Excel file (.xlsx or .xls)');
      setSelectedFile(null);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a file first');
      return;
    }

    setIsUploading(true);
    setError(null);
    setSuccess(null);

    const formData = new FormData();
    formData.append('file', selectedFile);

    try {
      const response = await axios.post('/api/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      setUploadedFile(response.data);
      setSuccess('File uploaded successfully!');
    } catch (error) {
      setError('Failed to upload file: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsUploading(false);
    }
  };

  const handleExecute = async () => {
    if (!uploadedFile) {
      setError('Please upload a file first');
      return;
    }

    setIsConverting(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await axios.post('/api/convert', {
        filename: uploadedFile.filename
      });

      setConvertedFile(response.data);
      setSuccess('File converted successfully!');
    } catch (error) {
      setError('Failed to convert file: ' + (error.response?.data?.error || error.message));
    } finally {
      setIsConverting(false);
    }
  };

  const handleDownload = async () => {
    if (!convertedFile) {
      setError('No converted file available');
      return;
    }

    try {
      const response = await axios.get(`/api/download/${convertedFile.filename}`, {
        responseType: 'blob',
      });

      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', convertedFile.filename);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      setError('Failed to download file: ' + (error.response?.data?.error || error.message));
    }
  };

  const resetProcess = () => {
    setSelectedFile(null);
    setUploadedFile(null);
    setConvertedFile(null);
    setError(null);
    setSuccess(null);
  };

  return (
    <div className="App">
      <div className="container">
        <h1>Excel File Converter</h1>
        <p className="subtitle">Upload your Excel file, convert it, and download the result</p>

        <div className="card">
          {/* Step 1: File Selection and Upload */}
          <div className="step">
            <h2>Step 1: Select and Upload File</h2>
            <div className="file-input-container">
              <input
                type="file"
                id="file-input"
                accept=".xlsx,.xls"
                onChange={handleFileSelect}
                className="file-input"
              />
              <label htmlFor="file-input" className="file-input-label">
                {selectedFile ? selectedFile.name : 'Choose Excel File'}
              </label>
            </div>
            
            <button
              onClick={handleUpload}
              disabled={!selectedFile || isUploading}
              className={`btn btn-primary ${!selectedFile || isUploading ? 'disabled' : ''}`}
            >
              {isUploading ? 'Uploading...' : 'Upload File'}
            </button>

            {uploadedFile && (
              <div className="success-message">
                ✅ File uploaded: {uploadedFile.originalName}
              </div>
            )}
          </div>

          {/* Step 2: Execute Conversion */}
          {uploadedFile && (
            <div className="step">
              <h2>Step 2: Execute Conversion</h2>
              <p>Ready to convert your Excel file with field mapping.</p>
              
              <button
                onClick={handleExecute}
                disabled={isConverting}
                className={`btn btn-secondary ${isConverting ? 'disabled' : ''}`}
              >
                {isConverting ? 'Converting...' : 'Execute Conversion'}
              </button>

              {convertedFile && (
                <div className="success-message">
                  ✅ File converted: {convertedFile.filename}
                </div>
              )}
            </div>
          )}

          {/* Step 3: Download */}
          {convertedFile && (
            <div className="step">
              <h2>Step 3: Download Converted File</h2>
              <p>Your converted file is ready for download.</p>
              
              <button
                onClick={handleDownload}
                className="btn btn-success"
              >
                📥 Download Converted File
              </button>
            </div>
          )}

          {/* Messages */}
          {error && (
            <div className="error-message">
              ❌ {error}
            </div>
          )}

          {success && (
            <div className="success-message">
              {success}
            </div>
          )}

          {/* Reset Button */}
          {(uploadedFile || convertedFile) && (
            <div className="step">
              <button
                onClick={resetProcess}
                className="btn btn-outline"
              >
                🔄 Start New Conversion
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default App;