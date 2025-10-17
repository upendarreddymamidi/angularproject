const express = require('express');
const multer = require('multer');
const cors = require('cors');
const path = require('path');
const fs = require('fs-extra');
const { v4: uuidv4 } = require('uuid');
const { exec } = require('child_process');

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Create directories if they don't exist
const uploadsDir = path.join(__dirname, '../uploads');
const convertedDir = path.join(__dirname, '../converted-files');
const pythonScriptPath = path.join(__dirname, '../python-converter/template_conversion.py');

fs.ensureDirSync(uploadsDir);
fs.ensureDirSync(convertedDir);

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadsDir);
  },
  filename: (req, file, cb) => {
    const uniqueId = uuidv4();
    const fileExtension = path.extname(file.originalname);
    const filename = `${uniqueId}${fileExtension}`;
    cb(null, filename);
  }
});

const upload = multer({
  storage: storage,
  fileFilter: (req, file, cb) => {
    // Accept only Excel files
    if (file.mimetype === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.mimetype === 'application/vnd.ms-excel' ||
        file.originalname.match(/\.(xlsx|xls)$/)) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files are allowed!'), false);
    }
  },
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB limit
  }
});

// Routes

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'OK', message: 'Excel Converter API is running' });
});

// Upload endpoint
app.post('/api/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }

    const fileInfo = {
      filename: req.file.filename,
      originalName: req.file.originalname,
      size: req.file.size,
      uploadTime: new Date().toISOString(),
      path: req.file.path
    };

    console.log('File uploaded successfully:', fileInfo);
    res.json(fileInfo);
  } catch (error) {
    console.error('Upload error:', error);
    res.status(500).json({ error: 'Failed to upload file: ' + error.message });
  }
});

// Convert endpoint
app.post('/api/convert', (req, res) => {
  try {
    const { filename } = req.body;
    
    if (!filename) {
      return res.status(400).json({ error: 'Filename is required' });
    }

    const inputPath = path.join(uploadsDir, filename);
    
    // Check if input file exists
    if (!fs.existsSync(inputPath)) {
      return res.status(404).json({ error: 'Input file not found' });
    }

    // Generate output filename
    const fileExtension = path.extname(filename);
    const baseName = path.basename(filename, fileExtension);
    const outputFilename = `converted_${baseName}${fileExtension}`;
    const outputPath = path.join(convertedDir, outputFilename);

    // Execute Python conversion script
    const pythonCommand = `python3 "${pythonScriptPath}" "${inputPath}" "${outputPath}"`;
    
    console.log('Executing conversion:', pythonCommand);
    
    exec(pythonCommand, (error, stdout, stderr) => {
      if (error) {
        console.error('Conversion error:', error);
        console.error('stderr:', stderr);
        return res.status(500).json({ 
          error: 'Conversion failed: ' + error.message,
          details: stderr
        });
      }

      // Check if output file was created
      if (!fs.existsSync(outputPath)) {
        return res.status(500).json({ 
          error: 'Conversion completed but output file not found' 
        });
      }

      const convertedFileInfo = {
        filename: outputFilename,
        originalFilename: filename,
        path: outputPath,
        size: fs.statSync(outputPath).size,
        convertedTime: new Date().toISOString()
      };

      console.log('File converted successfully:', convertedFileInfo);
      console.log('Python output:', stdout);
      
      res.json(convertedFileInfo);
    });

  } catch (error) {
    console.error('Convert endpoint error:', error);
    res.status(500).json({ error: 'Failed to convert file: ' + error.message });
  }
});

// Download endpoint
app.get('/api/download/:filename', (req, res) => {
  try {
    const { filename } = req.params;
    const filePath = path.join(convertedDir, filename);

    // Check if file exists
    if (!fs.existsSync(filePath)) {
      return res.status(404).json({ error: 'File not found' });
    }

    // Set appropriate headers for file download
    res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    
    // Stream the file
    const fileStream = fs.createReadStream(filePath);
    fileStream.pipe(res);

    fileStream.on('error', (error) => {
      console.error('Download stream error:', error);
      if (!res.headersSent) {
        res.status(500).json({ error: 'Failed to download file' });
      }
    });

    console.log('File downloaded:', filename);

  } catch (error) {
    console.error('Download endpoint error:', error);
    res.status(500).json({ error: 'Failed to download file: ' + error.message });
  }
});

// List uploaded files (for debugging)
app.get('/api/files/uploaded', (req, res) => {
  try {
    const files = fs.readdirSync(uploadsDir).map(filename => {
      const filePath = path.join(uploadsDir, filename);
      const stats = fs.statSync(filePath);
      return {
        filename,
        size: stats.size,
        uploadTime: stats.mtime
      };
    });
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list files: ' + error.message });
  }
});

// List converted files (for debugging)
app.get('/api/files/converted', (req, res) => {
  try {
    const files = fs.readdirSync(convertedDir).map(filename => {
      const filePath = path.join(convertedDir, filename);
      const stats = fs.statSync(filePath);
      return {
        filename,
        size: stats.size,
        convertedTime: stats.mtime
      };
    });
    res.json(files);
  } catch (error) {
    res.status(500).json({ error: 'Failed to list converted files: ' + error.message });
  }
});

// Error handling middleware
app.use((error, req, res, next) => {
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File too large. Maximum size is 10MB.' });
    }
  }
  
  console.error('Unhandled error:', error);
  res.status(500).json({ error: 'Internal server error: ' + error.message });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({ error: 'Endpoint not found' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Excel Converter API server running on port ${PORT}`);
  console.log(`Uploads directory: ${uploadsDir}`);
  console.log(`Converted files directory: ${convertedDir}`);
  console.log(`Python script path: ${pythonScriptPath}`);
});