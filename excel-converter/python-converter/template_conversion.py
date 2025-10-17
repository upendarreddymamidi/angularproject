#!/usr/bin/env python3
"""
Excel Template Conversion Script

This script reads an Excel file, applies field mapping and transformations,
and outputs a converted Excel file with the new structure.

Usage: python template_conversion.py <input_file> <output_file>
"""

import sys
import pandas as pd
import numpy as np
from datetime import datetime
import os
import json

def load_field_mapping():
    """
    Define the field mapping configuration.
    This can be customized based on your specific requirements.
    """
    return {
        # Original column name -> New column name
        'Name': 'Full Name',
        'Email': 'Email Address', 
        'Phone': 'Phone Number',
        'Address': 'Full Address',
        'City': 'City',
        'State': 'State/Province',
        'ZIP': 'Postal Code',
        'Country': 'Country',
        'Company': 'Organization',
        'Title': 'Job Title',
        'Department': 'Department',
        'Salary': 'Annual Salary',
        'Start Date': 'Employment Start Date',
        'End Date': 'Employment End Date',
        'Status': 'Employment Status',
        'Notes': 'Additional Notes'
    }

def get_data_transformations():
    """
    Define data transformation rules.
    """
    return {
        'Phone Number': lambda x: format_phone_number(x),
        'Annual Salary': lambda x: format_currency(x),
        'Employment Start Date': lambda x: format_date(x),
        'Employment End Date': lambda x: format_date(x),
        'Email Address': lambda x: str(x).lower().strip() if pd.notna(x) else '',
        'Full Name': lambda x: str(x).title().strip() if pd.notna(x) else '',
        'Employment Status': lambda x: standardize_status(x)
    }

def format_phone_number(phone):
    """Format phone number to standard format."""
    if pd.isna(phone):
        return ''
    
    # Remove all non-digit characters
    digits = ''.join(filter(str.isdigit, str(phone)))
    
    # Format based on length
    if len(digits) == 10:
        return f"({digits[:3]}) {digits[3:6]}-{digits[6:]}"
    elif len(digits) == 11 and digits[0] == '1':
        return f"+1 ({digits[1:4]}) {digits[4:7]}-{digits[7:]}"
    else:
        return str(phone)  # Return original if can't format

def format_currency(amount):
    """Format currency values."""
    if pd.isna(amount):
        return ''
    
    try:
        # Remove any existing currency symbols and convert to float
        clean_amount = str(amount).replace('$', '').replace(',', '').strip()
        if clean_amount == '':
            return ''
        
        numeric_amount = float(clean_amount)
        return f"${numeric_amount:,.2f}"
    except (ValueError, TypeError):
        return str(amount)

def format_date(date_value):
    """Format date values to consistent format."""
    if pd.isna(date_value):
        return ''
    
    try:
        # If it's already a datetime object
        if isinstance(date_value, pd.Timestamp):
            return date_value.strftime('%Y-%m-%d')
        
        # Try to parse various date formats
        date_obj = pd.to_datetime(date_value, errors='coerce')
        if pd.isna(date_obj):
            return str(date_value)  # Return original if can't parse
        
        return date_obj.strftime('%Y-%m-%d')
    except:
        return str(date_value)

def standardize_status(status):
    """Standardize employment status values."""
    if pd.isna(status):
        return 'Unknown'
    
    status_str = str(status).lower().strip()
    
    status_mapping = {
        'active': 'Active',
        'inactive': 'Inactive',
        'terminated': 'Terminated',
        'resigned': 'Resigned',
        'retired': 'Retired',
        'on leave': 'On Leave',
        'part-time': 'Part-Time',
        'full-time': 'Full-Time',
        'contract': 'Contract',
        'temporary': 'Temporary'
    }
    
    return status_mapping.get(status_str, str(status).title())

def add_computed_columns(df):
    """Add computed columns based on existing data."""
    computed_columns = {}
    
    # Add processing timestamp
    computed_columns['Processing Date'] = datetime.now().strftime('%Y-%m-%d %H:%M:%S')
    
    # Add full name from first and last name if they exist separately
    if 'First Name' in df.columns and 'Last Name' in df.columns:
        computed_columns['Full Name'] = df['First Name'].astype(str) + ' ' + df['Last Name'].astype(str)
    
    # Add age calculation if birth date exists
    if 'Birth Date' in df.columns or 'DOB' in df.columns:
        birth_col = 'Birth Date' if 'Birth Date' in df.columns else 'DOB'
        try:
            birth_dates = pd.to_datetime(df[birth_col], errors='coerce')
            today = pd.Timestamp.now()
            computed_columns['Age'] = ((today - birth_dates).dt.days / 365.25).round().astype('Int64')
        except:
            pass
    
    # Add years of service if start date exists
    if 'Employment Start Date' in df.columns or 'Start Date' in df.columns:
        start_col = 'Employment Start Date' if 'Employment Start Date' in df.columns else 'Start Date'
        try:
            start_dates = pd.to_datetime(df[start_col], errors='coerce')
            today = pd.Timestamp.now()
            computed_columns['Years of Service'] = ((today - start_dates).dt.days / 365.25).round(1)
        except:
            pass
    
    # Add the computed columns to the dataframe
    for col_name, col_data in computed_columns.items():
        df[col_name] = col_data
    
    return df

def convert_excel_file(input_file, output_file):
    """
    Main conversion function that processes the Excel file.
    """
    try:
        print(f"Starting conversion of {input_file}")
        
        # Read the Excel file
        # Try to read from the first sheet
        try:
            df = pd.read_excel(input_file, sheet_name=0)
        except Exception as e:
            print(f"Error reading Excel file: {e}")
            return False
        
        print(f"Loaded {len(df)} rows and {len(df.columns)} columns")
        print(f"Original columns: {list(df.columns)}")
        
        # Get field mapping and transformations
        field_mapping = load_field_mapping()
        transformations = get_data_transformations()
        
        # Apply field mapping (rename columns)
        df_converted = df.copy()
        
        # Rename columns based on mapping
        columns_to_rename = {}
        for old_col, new_col in field_mapping.items():
            if old_col in df_converted.columns:
                columns_to_rename[old_col] = new_col
        
        if columns_to_rename:
            df_converted = df_converted.rename(columns=columns_to_rename)
            print(f"Renamed columns: {columns_to_rename}")
        
        # Apply data transformations
        for column, transform_func in transformations.items():
            if column in df_converted.columns:
                try:
                    print(f"Applying transformation to column: {column}")
                    df_converted[column] = df_converted[column].apply(transform_func)
                except Exception as e:
                    print(f"Warning: Failed to transform column {column}: {e}")
        
        # Add computed columns
        df_converted = add_computed_columns(df_converted)
        
        # Clean up data
        # Remove completely empty rows
        df_converted = df_converted.dropna(how='all')
        
        # Fill NaN values with empty strings for string columns
        for col in df_converted.select_dtypes(include=['object']).columns:
            df_converted[col] = df_converted[col].fillna('')
        
        print(f"Final columns: {list(df_converted.columns)}")
        print(f"Final data shape: {df_converted.shape}")
        
        # Create output directory if it doesn't exist
        output_dir = os.path.dirname(output_file)
        if output_dir and not os.path.exists(output_dir):
            os.makedirs(output_dir)
        
        # Write the converted file
        with pd.ExcelWriter(output_file, engine='openpyxl') as writer:
            # Write main data to first sheet
            df_converted.to_excel(writer, sheet_name='Converted Data', index=False)
            
            # Create a summary sheet
            summary_data = {
                'Metric': [
                    'Original Rows',
                    'Final Rows', 
                    'Original Columns',
                    'Final Columns',
                    'Processing Date',
                    'Input File',
                    'Output File'
                ],
                'Value': [
                    len(df),
                    len(df_converted),
                    len(df.columns),
                    len(df_converted.columns),
                    datetime.now().strftime('%Y-%m-%d %H:%M:%S'),
                    os.path.basename(input_file),
                    os.path.basename(output_file)
                ]
            }
            
            summary_df = pd.DataFrame(summary_data)
            summary_df.to_excel(writer, sheet_name='Conversion Summary', index=False)
            
            # Create a mapping sheet showing column transformations
            mapping_data = []
            for old_col in df.columns:
                new_col = field_mapping.get(old_col, old_col)
                mapping_data.append({
                    'Original Column': old_col,
                    'New Column': new_col,
                    'Transformed': 'Yes' if new_col in transformations else 'No'
                })
            
            mapping_df = pd.DataFrame(mapping_data)
            mapping_df.to_excel(writer, sheet_name='Column Mapping', index=False)
        
        print(f"Conversion completed successfully. Output saved to: {output_file}")
        return True
        
    except Exception as e:
        print(f"Error during conversion: {e}")
        import traceback
        traceback.print_exc()
        return False

def main():
    """Main function to handle command line arguments."""
    if len(sys.argv) != 3:
        print("Usage: python template_conversion.py <input_file> <output_file>")
        print("Example: python template_conversion.py input.xlsx output.xlsx")
        sys.exit(1)
    
    input_file = sys.argv[1]
    output_file = sys.argv[2]
    
    # Validate input file exists
    if not os.path.exists(input_file):
        print(f"Error: Input file '{input_file}' does not exist.")
        sys.exit(1)
    
    # Validate input file is an Excel file
    if not input_file.lower().endswith(('.xlsx', '.xls')):
        print(f"Error: Input file must be an Excel file (.xlsx or .xls)")
        sys.exit(1)
    
    # Perform conversion
    success = convert_excel_file(input_file, output_file)
    
    if success:
        print("Conversion completed successfully!")
        sys.exit(0)
    else:
        print("Conversion failed!")
        sys.exit(1)

if __name__ == "__main__":
    main()