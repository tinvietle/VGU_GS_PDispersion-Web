import { useRef, type ChangeEvent } from 'react';
import type { Student } from '../utils/graphColoring';

interface CsvImportProps {
    onStudentsLoaded: (students: Student[]) => void;
    studentCount: number;
}

const SAMPLE_ROWS = [
    '1,Alice Nguyen',
    '2,Bob Tran',
    '3,Charlie Le',
    '4,Diana Pham',
    '5,Edward Hoang',
    '6,Fiona Vu',
    '7,George Dao',
    '8,Hannah Bui',
    '9,Ivan Do',
    '10,Julia Ngo',
    '11,Kevin Ly',
    '12,Linda Huynh',
];

const downloadSample = () => {
    const content = ['id,name', ...SAMPLE_ROWS].join('\n');
    const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'students_sample.csv';
    a.click();
    URL.revokeObjectURL(url);
};

const parseCSV = (text: string): Student[] => {
    const lines = text.trim().split(/\r?\n/);
    // Detect & skip header line
    const firstLine = lines[0].toLowerCase();
    const hasHeader = firstLine.includes('id') || firstLine.includes('name');
    const dataLines = hasHeader ? lines.slice(1) : lines;

    return dataLines
        .filter(l => l.trim())
        .map(line => {
            // Handle quoted fields
            const parts = line.match(/(".*?"|[^,]+)/g) ?? line.split(',');
            const id = parts[0]?.replace(/"/g, '').trim() ?? '';
            const name = parts[1]?.replace(/"/g, '').trim() ?? '';
            return { id, name };
        })
        .filter(s => s.id && s.name);
};

export const CsvImport = ({ onStudentsLoaded, studentCount }: CsvImportProps) => {
    const fileRef = useRef<HTMLInputElement>(null);

    const handleFile = (e: ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = ev => {
            const text = ev.target?.result as string;
            const students = parseCSV(text);
            if (students.length === 0) {
                alert('No valid students found in the CSV. Expected columns: id, name');
                return;
            }
            onStudentsLoaded(students);
        };
        reader.readAsText(file);
        // Reset so the same file can be re-loaded
        e.target.value = '';
    };

    return (
        <div style={cardStyle}>
            <h2 style={{ marginTop: 0 }}>👥 Student Roster</h2>

            <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap', justifyContent: 'center', marginBottom: '1rem' }}>
                <button onClick={downloadSample} style={btnStyle('#2563eb')}>
                    ⬇ Download Sample CSV
                </button>
                <button onClick={() => fileRef.current?.click()} style={btnStyle('#059669')}>
                    📂 Upload CSV
                </button>
                <input
                    ref={fileRef}
                    type="file"
                    accept=".csv,text/csv"
                    style={{ display: 'none' }}
                    onChange={handleFile}
                />
            </div>

            {studentCount > 0 ? (
                <p style={{ color: '#86efac', margin: 0 }}>
                    ✓ <strong>{studentCount}</strong> student{studentCount !== 1 ? 's' : ''} loaded
                </p>
            ) : (
                <p style={{ color: '#9ca3af', margin: 0, fontSize: '0.9em' }}>
                    No roster loaded — using auto-generated students.<br />
                    Upload a CSV with columns: <code>id, name</code>
                </p>
            )}
        </div>
    );
};

const cardStyle: React.CSSProperties = {
    background: '#1e1e2e',
    border: '1px solid #3b3b5c',
    borderRadius: '10px',
    padding: '1.5rem',
    marginBottom: '1rem',
};

const btnStyle = (bg: string): React.CSSProperties => ({
    background: bg,
    color: '#fff',
    border: 'none',
    borderRadius: '6px',
    padding: '0.5rem 1.1rem',
    cursor: 'pointer',
    fontSize: '0.95em',
    fontWeight: 600,
});
