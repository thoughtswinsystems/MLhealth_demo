import React, { useEffect, useState } from "react";

const SqlDatatableComponent = ({ tableData }) => {
  const [selectedTableIndex, setSelectedTableIndex] = useState(0);

  useEffect(() => {
    console.log("tableData:", tableData);
  }, [tableData]);

  const isMultipleTables = Array.isArray(tableData[0]);
  const tables = isMultipleTables ? tableData : [tableData];

  const selectedTable = tables[selectedTableIndex] || [];
  const headers = selectedTable.length ? Object.keys(selectedTable[0]) : [];

  return (
    <>
      {tables.length > 1 && (
        <div className="flex gap-2 mb-2 mt-2 ">
          {tables.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedTableIndex(idx)}
              className={`cursor-pointer inline-flex items-center px-[16px] py-[12px] text-sm font-medium text-gray-700 bg-custom-contextBgColor border border-[#E2E8F0] rounded-[16px] whitespace-nowrap max-w-full overflow-hidden
                  hover:bg-custom-contextHoverButtonColor ${
                    selectedTableIndex === idx
                      ? "!bg-custom-contextHoverButtonColor"
                      : ""
                  }`}
            >
              Table {idx + 1}
            </button>
          ))}
        </div>
      )}

      {selectedTable.length > 0 ? (
        <div className="container mt-2 ">
          <div className="border mr-auto border-gray-200 w-fit max-h-[250px] overflow-auto">
            <table className="border relative border-gray-300 rounded-2xl mh-[70vh] w-full">
              <thead className="sticky top-0">
                <tr className="border-b-2 border-gray-300">
                  {headers.map((header) => (
                    <th
                      key={header}
                      className="text-xs font-semibold bg-gray-200 text-black ps-4 py-2 px-4"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {selectedTable.map((row, rowIndex) => (
                  <tr
                    key={rowIndex}
                    className="border-b-2 border-gray-300 bg-white"
                  >
                    {headers.map((header) => (
                      <td key={header} className="py-3 px-4">
                        {row[header]}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <div>No data available.</div>
      )}
    </>
  );
};

export default SqlDatatableComponent;
