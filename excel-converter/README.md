# Excel File Converter

A complete web application for uploading, converting, and downloading Excel files with field mapping and data transformation capabilities.

## 🚀 Features

- **Modern React UI** - Clean, responsive interface with step-by-step workflow
- **File Upload** - Secure Excel file upload with validation
- **Field Mapping** - Automatic column renaming and data transformation
- **Data Processing** - Python-based Excel processing with pandas
- **Download** - Instant download of converted files
- **Multi-sheet Output** - Converted data, summary, and mapping information

## 🏗️ Architecture

```
excel-converter/
├── frontend/          # React.js UI (Port 3000)
├── backend/           # Node.js API (Port 3001)  
├── python-converter/  # Python conversion script
├── uploads/           # Temporary uploaded files
└── converted-files/   # Processed output files
```

## 📋 Prerequisites

- **Node.js** (v14 or higher)
- **Python 3** (v3.7 or higher)
- **npm** or **yarn**

## 🛠️ Installation

### Quick Setup (Recommended)

```bash
cd excel-converter
npm install
npm run setup
```

### Manual Setup

1. **Install root dependencies:**
   ```bash
   cd excel-converter
   npm install
   ```

2. **Install frontend dependencies:**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

3. **Install backend dependencies:**
   ```bash
   cd backend
   npm install
   cd ..
   ```

4. **Install Python dependencies:**
   ```bash
   cd python-converter
   pip install -r requirements.txt
   cd ..
   ```

## 🚀 Running the Application

### Development Mode

Start both frontend and backend simultaneously:
```bash
npm start
```

This will start:
- Frontend: http://localhost:3000
- Backend API: http://localhost:3001

### Individual Services

**Frontend only:**
```bash
npm run start-frontend
```

**Backend only:**
```bash
npm run start-backend
```

### Production Mode

```bash
npm run start-production
```

## 📖 Usage

1. **Open the application** in your browser at `http://localhost:3000`

2. **Upload Excel File:**
   - Click "Choose Excel File" 
   - Select a `.xlsx` or `.xls` file
   - Click "Upload File"

3. **Execute Conversion:**
   - Once uploaded, click "Execute Conversion"
   - The Python script will process your file with field mapping

4. **Download Result:**
   - Click "Download Converted File" to get your processed Excel file

## 🔧 Field Mapping Configuration

The conversion script applies the following transformations:

### Column Mapping
| Original Column | New Column |
|----------------|------------|
| Name | Full Name |
| Email | Email Address |
| Phone | Phone Number |
| Address | Full Address |
| ZIP | Postal Code |
| Company | Organization |
| Salary | Annual Salary |

### Data Transformations
- **Phone Numbers:** Formatted to `(123) 456-7890`
- **Currency:** Formatted to `$1,234.56`
- **Dates:** Standardized to `YYYY-MM-DD`
- **Email:** Converted to lowercase
- **Names:** Title case formatting
- **Status:** Standardized employment status values

### Computed Columns
- **Processing Date:** Timestamp of conversion
- **Age:** Calculated from birth date (if available)
- **Years of Service:** Calculated from start date (if available)

## 📁 Output Structure

The converted Excel file contains three sheets:

1. **Converted Data** - Your transformed data
2. **Conversion Summary** - Processing statistics
3. **Column Mapping** - Transformation details

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/upload` | Upload Excel file |
| POST | `/api/convert` | Convert uploaded file |
| GET | `/api/download/:filename` | Download converted file |
| GET | `/api/health` | Health check |
| GET | `/api/files/uploaded` | List uploaded files |
| GET | `/api/files/converted` | List converted files |

## 🛠️ Customization

### Modifying Field Mapping

Edit `python-converter/template_conversion.py`:

```python
def load_field_mapping():
    return {
        'YourColumn': 'NewColumnName',
        # Add your mappings here
    }
```

### Adding Data Transformations

```python
def get_data_transformations():
    return {
        'YourColumn': lambda x: your_transform_function(x),
        # Add your transformations here
    }
```

### Frontend Styling

Modify `frontend/src/App.css` to customize the UI appearance.

## 🐛 Troubleshooting

### Common Issues

**"Python command not found"**
- Ensure Python 3 is installed and accessible as `python3`
- On Windows, you may need to use `python` instead of `python3`

**"Module not found" errors**
- Run `pip install -r requirements.txt` in the `python-converter` directory

**Upload fails**
- Check file size (max 10MB)
- Ensure file is a valid Excel format (.xlsx or .xls)

**Conversion fails**
- Check the backend console for Python error messages
- Verify the uploaded file isn't corrupted

### Debug Mode

Enable detailed logging by checking the browser console and backend terminal output.

## 📝 File Limits

- **Maximum file size:** 10MB
- **Supported formats:** .xlsx, .xls
- **Temporary storage:** Files are automatically managed

## 🔒 Security Notes

- Files are stored temporarily and should be cleaned up regularly
- No authentication is implemented (add as needed for production)
- Input validation is performed on file types and sizes

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

This project is licensed under the MIT License.

## 🆘 Support

For issues and questions:
1. Check the troubleshooting section
2. Review console logs for error messages
3. Ensure all dependencies are properly installed

---

**Happy converting! 🎉**