'use client'
import { useState, useEffect } from "react";


import { DndContext, closestCenter } from "@dnd-kit/core";
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
  arrayMove
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
export default function ExpenseTracker() {

  // ===== STATE =====
  const [expenses, setExpenses] = useState([]);
  const [categories, setCategories] = useState([
    "Pet", "Grab", "SMRT", "Groceries", "Shopping"
  ]);

  const [name, setName] = useState("");
  const [amount, setAmount] = useState(0);
  const [category, setCategory] = useState("Shopping");
  const [date, setDate] = useState(() =>
    new Date().toISOString().split("T")[0]
  );

  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState("");
  const [editAmount, setEditAmount] = useState("");
  const [editDate, setEditDate] = useState("");

  const [newCategory, setNewCategory] = useState("");
  const [showCategories, setShowCategories] = useState(false);
  const [search, setSearch] = useState("");
  const [categoryOrder, setCategoryOrder] = useState([]);

  const [showAllExpenses, setShowAllExpenses] = useState(false);
  const [sortMode, setSortMode] = useState("total"); // "total" | "latest"

  // ===== STORAGE =====
  useEffect(() => {
    const saved = localStorage.getItem("expenses");
    if (saved) setExpenses(JSON.parse(saved));

    const savedCats = localStorage.getItem("categories");
    if (savedCats) setCategories(JSON.parse(savedCats));
  }, []);

  useEffect(() => {
    localStorage.setItem("expenses", JSON.stringify(expenses));
  }, [expenses]);

  useEffect(() => {
    localStorage.setItem("categories", JSON.stringify(categories));
  }, [categories]);
  // load
useEffect(() => {
  const saved = localStorage.getItem("categoryOrder");
  if (saved) {
    setCategoryOrder(JSON.parse(saved));
  }
}, []);

// persist
useEffect(() => {
  if (categoryOrder.length) {
    localStorage.setItem("categoryOrder", JSON.stringify(categoryOrder));
  }
}, [categoryOrder]);
useEffect(() => {
  setCategoryOrder(prev => {
    if (!prev.length) return categories;

    // keep existing order, add new categories
    const newOnes = categories.filter(c => !prev.includes(c));
    return [...prev, ...newOnes].filter(c => categories.includes(c));
  });
}, [categories]);

  // ===== CATEGORY =====
  const filteredCategories = categories.filter(c =>
    c.toLowerCase().includes(search.toLowerCase())
  );

  const addCategory = () => {
    if (!newCategory || categories.includes(newCategory)) return;
    setCategories(prev => [...prev, newCategory]);
    setNewCategory("");
  };

  const deleteCategory = (cat) => {
    setCategories(prev => prev.filter(c => c !== cat));
  };

  const editCategory = (oldName) => {
    const newName = prompt("Rename category:", oldName);
    if (!newName) return;
    if (categories.includes(newName)) {
  alert("Category already exists");
  return;
}

    setCategories(prev =>
      prev.map(c => (c === oldName ? newName : c))
    );

    setExpenses(prev =>
      prev.map(e =>
        e.category === oldName ? { ...e, category: newName } : e
      )
    );
  };

  // ===== EXPENSE =====
  const visibleExpenses = showAllExpenses
    ? expenses
    : expenses.slice(0, 10);

  const addExpense = () => {
  const finalAmount = Number(amount);

  if (!name || !finalAmount) {
    alert("Please enter name and amount");
    return;
  }

  const newExpense = {
    id: Date.now(),
    name,
    amount: finalAmount,
    category,
    date
  };

  console.log("ADDING:", finalAmount); // 👈 debug line

  setExpenses(prev => [newExpense, ...prev]);

  setName("");
  setAmount(0);
};

  const deleteExpense = (id) => {
    setExpenses(prev => prev.filter(e => e.id !== id));
  };

  const startEdit = (e) => {
    setEditingId(e.id);
    setEditName(e.name);
    setEditAmount(e.amount);
    setEditDate(e.date);
  };

  const saveEdit = (id) => {
    setExpenses(prev =>
      prev.map(e =>
        e.id === id
          ? {
              ...e,
              name: editName,
              amount: parseFloat(editAmount),
              date: editDate
            }
          : e
      )
    );
    setEditingId(null);
  };

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  // ===== PIVOT =====

// months
const months = [...new Set(
  expenses.filter(e => e.date).map(e => e.date.slice(0, 7))
)].sort().reverse();

// base categories
const allCategoriesBase = [...new Set([
  ...categories,
  ...expenses.map(e => e.category)
])];

// build pivot
const pivot = {};
allCategoriesBase.forEach(cat => {
  pivot[cat] = {};
  months.forEach(month => {
    pivot[cat][month] = 0;
  });
});

// fill pivot
expenses.forEach(e => {
  if (!e.date) return;
  const month = e.date.slice(0, 7);

  if (!pivot[e.category]) {
    pivot[e.category] = {};
    months.forEach(m => {
      pivot[e.category][m] = 0;
    });
  }

  pivot[e.category][month] += e.amount;
});

// sort categories
const sortedCategories = [...allCategoriesBase].sort((a, b) => {
  if (sortMode === "latest") {
    const m = months[0];
    return (pivot[b]?.[m] || 0) - (pivot[a]?.[m] || 0);
  }

  const totalA = months.reduce((sum, m) => sum + (pivot[a]?.[m] || 0), 0);
  const totalB = months.reduce((sum, m) => sum + (pivot[b]?.[m] || 0), 0);

  return totalB - totalA;
});

const displayCategories = (categoryOrder.length
  ? categoryOrder
  : sortedCategories
).filter(cat => allCategoriesBase.includes(cat));

function SortableRow({ id, children }) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition
  } = useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      {children}
    </div>
  );
}


  // ===== UI =====
  return (
    <div style={{ padding: 20, maxWidth: 800, margin: "0 auto" }}>
      <h1>Expense Tracker</h1>

      {/* ADD CATEGORY */}
      <div style={{ display: "flex", gap: 10, marginBottom: 10 }}>
        <input
          placeholder="New category"
          value={newCategory}
          onChange={(e) => setNewCategory(e.target.value)}
        />
        <button onClick={addCategory}>Add</button>
      </div>

      {/* CATEGORY PANEL */}
      <div
        onClick={() => setShowCategories(!showCategories)}
        style={{ cursor: "pointer", fontWeight: "bold", marginBottom: 10 }}
      >
        Categories ({categories.length}) {showCategories ? "▲" : "▼"}
      </div>

      {showCategories && (
        <>
          <input
            placeholder="Search category..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ marginBottom: 10, width: "100%" }}
          />

          <ul style={{ padding: 10, listStyle: "none", maxHeight: 200, overflowY: "auto", border: "1px solid #333" }}>
            {filteredCategories.map(cat => (
              <li key={cat} style={{ display: "flex", justifyContent: "space-between", marginBottom: 6 }}>
                <span>{cat}</span>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => editCategory(cat)}>Edit</button>
                  <button onClick={() => deleteCategory(cat)}>Delete</button>
                </div>
              </li>
            ))}
          </ul>
        </>
      )}

      {/* ADD EXPENSE */}
      <div style={{ border: "1px solid #333", borderRadius: 10, padding: 16, marginBottom: 20 }}>
        <div style={{ display: "flex", gap: 10, flexWrap: "wrap", marginBottom: 10 }}>
          <input placeholder="Name" value={name} onChange={(e) => setName(e.target.value)} />
          <input type="number" placeholder="Amount" value={amount || ""} onChange={(e) => setAmount(Number(e.target.value))}
/>
          <select value={category} onChange={(e) => setCategory(e.target.value)}>
            {categories.map(cat => <option key={cat}>{cat}</option>)}
          </select>
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          <button onClick={addExpense}>Add</button>
        </div>

        <div><strong>Total:</strong> ${total.toFixed(2)}</div>
      </div>

      {/* EXPENSE LIST */}
      <ul style={{ padding: 0, listStyle: "none" }}>
        {visibleExpenses.map(e => (
          <li key={e.id} style={{
            display: "grid",
            gridTemplateColumns: "2fr 1fr 2fr 1.5fr 1.5fr",
            columnGap: "16px",
            alignItems: "center",
            padding: "6px 0",
            borderBottom: "1px solid #222"
          }}>
            {editingId === e.id ? (
              <>
                <input value={editName} onChange={(ev) => setEditName(ev.target.value)} />
                <input type="number" value={editAmount} onChange={(ev) => setEditAmount(ev.target.value)} />
                <input type="text" value={e.category} disabled />
                <input type="date" value={editDate} onChange={(ev) => setEditDate(ev.target.value)} />
                <button onClick={() => saveEdit(e.id)}>Save</button>
              </>
            ) : (
              <>
                <div>{e.name}</div>
                <div style={{ textAlign: "right" }}>${e.amount.toFixed(2)}</div>
                <div>{e.category}</div>
                <div>{e.date}</div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button onClick={() => startEdit(e)}>Edit</button>
                  <button onClick={() => deleteExpense(e.id)}>Delete</button>
                </div>
              </>
            )}
          </li>
        ))}
      </ul>

      {expenses.length > 10 && (
        <div style={{ marginTop: 10 }}>
          <button onClick={() => setShowAllExpenses(prev => !prev)}>
            {showAllExpenses ? "Show Less" : `Show ${expenses.length - 10} More`}
          </button>
        </div>
      )}

      {/* PIVOT TABLE */}
      <div style={{ marginTop: 30 }}>
  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
    <h3>Category Spending by Month</h3>
    <button onClick={() => setSortMode(prev => prev === "total" ? "latest" : "total")}>
      Sort: {sortMode === "total" ? "Total" : "Latest Month"}
    </button>
  </div>

  {/* GRID HEADER */}
  <div style={{
    display: "grid",
    gridTemplateColumns: `200px repeat(${months.length}, 120px)`,
    columnGap: "16px",
    rowGap: "8px"
  }}>
    <div style={{ fontWeight: "bold" }}>Category</div>

    {months.map(month => (
      <div key={month} style={{ textAlign: "right", fontWeight: "bold" }}>
        {new Date(month + "-01").toLocaleString("default", {
          month: "short",
          year: "numeric"
        })}
      </div>
    ))}
  </div>

  {/* DRAGGABLE ROWS */}
  <DndContext
    collisionDetection={closestCenter}
    onDragEnd={(event) => {
      const { active, over } = event;
      if (!over || active.id === over.id) return;

      setCategoryOrder((items) => {
        const oldIndex = items.indexOf(active.id);
        const newIndex = items.indexOf(over.id);
        return arrayMove(items, oldIndex, newIndex);
      });
    }}
  >
    <SortableContext
      items={displayCategories}
      strategy={verticalListSortingStrategy}
    >
      {displayCategories.map(cat => (
        <SortableRow key={cat} id={cat}>
          <div style={{
            display: "grid",
            gridTemplateColumns: `200px repeat(${months.length}, 120px)`,
            columnGap: "16px",
            alignItems: "center"
          }}>
            <div>{cat}</div>

            {months.map(month => (
              <div key={cat + month} style={{ textAlign: "right" }}>
                ${(pivot[cat]?.[month] || 0).toFixed(2)}
              </div>
            ))}
          </div>
        </SortableRow>
      ))}
    </SortableContext>
  </DndContext>
</div>
    </div>
  );
}