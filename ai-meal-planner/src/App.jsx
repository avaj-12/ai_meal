import React, { useState } from 'react';
import {
  ChefHat, CheckCircle2, Loader2, Sparkles,
  Clock, Users, RefreshCw, Download, ExternalLink, DollarSign
} from 'lucide-react';
import { fetchMealPlan, fetchAlternativeMeal } from './utils/spoonacular';
import './index.css';

// ─── constants ───────────────────────────────────────────────
const SPOONACULAR_API_KEY = 'cc852626a9b24933893a784cfd58986d';

const DIETS = [
  { label: 'Standard / None', value: 'standard' },
  { label: 'Vegetarian', value: 'vegetarian' },
  { label: 'Vegan', value: 'vegan' },
  { label: 'Gluten Free', value: 'gluten free' },
  { label: 'Ketogenic', value: 'ketogenic' },
  { label: 'Paleo', value: 'paleo' },
];

// ─── helpers ─────────────────────────────────────────────────
function buildGroceryList(meals) {
  return meals.map(meal => ({
    mealType: meal.type,
    recipeName: meal.name,
    sourceName: meal.sourceName || 'Original Recipe',
    ingredients: meal.ingredients.map(i => ({ name: i.name, original: i.original })),
  }));
}

function calcBudget(meals, budgetPref) {
  const total = meals.reduce((s, m) => s + parseFloat(m.price || 0), 0);
  const limit = parseFloat(budgetPref) || 50;
  let status = 'feasible';
  let message = 'Your budget comfortably covers this meal plan.';
  if (total > limit) {
    status = 'over';
    message = `Approximately $${(total - limit).toFixed(2)} over your budget.`;
  } else if (total > limit * 0.8) {
    status = 'warning';
    message = 'You are close to your budget limit — choose wisely!';
  }
  return { estimatedCost: total.toFixed(2), budget: limit.toFixed(2), status, message };
}

// ─── App ─────────────────────────────────────────────────────
export default function App() {
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(null);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [preferences, setPreferences] = useState({
    diet: 'standard', calories: 2000, budget: 50, exclusions: '',
  });

  const handleChange = e => {
    const { name, value } = e.target;
    setPreferences(p => ({ ...p, [name]: value }));
  };

  // ── Generate ──
  const handleGenerate = async e => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await fetchMealPlan(preferences, SPOONACULAR_API_KEY);
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to generate meal plan. Check your API key.');
    } finally {
      setLoading(false);
    }
  };

  // ── Refresh single meal ──
  const handleRefresh = async (idx, type) => {
    setRefreshing(idx);
    try {
      const newMeal = await fetchAlternativeMeal(type, preferences, SPOONACULAR_API_KEY);
      setResult(prev => {
        const meals = [...prev.meals];
        meals[idx] = newMeal;
        return {
          ...prev,
          meals,
          groceryList: buildGroceryList(meals),
          budgetAnalysis: calcBudget(meals, preferences.budget),
        };
      });
    } catch (err) {
      alert('Could not fetch an alternative. API quota may be reached.');
    } finally {
      setRefreshing(null);
    }
  };

  // ── Export ──
  const exportList = () => {
    if (!result?.groceryList) return;
    let txt = 'AI MEAL PLANNER — GROCERY LIST\n================================\n';
    result.groceryList.forEach(g => {
      txt += `\n[${g.mealType.toUpperCase()}] ${g.recipeName}\nSource: ${g.sourceName}\n`;
      txt += '─'.repeat(36) + '\n';
      g.ingredients.forEach(i => { txt += `  • ${i.original}\n`; });
    });
    const a = Object.assign(document.createElement('a'), {
      href: URL.createObjectURL(new Blob([txt], { type: 'text/plain' })),
      download: 'grocery-list.txt',
    });
    document.body.appendChild(a);
    a.click();
    a.remove();
  };

  // ── Render ──
  return (
    <div className="app-wrap">

      {/* Header */}
      <header className="app-header">
        <h1>AI Meal Planner</h1>
        <p>Personalized daily meal plan &amp; grocery list, powered by Spoonacular.</p>
      </header>

      <div className="main-grid">

        {/* ── Sidebar Form ── */}
        <aside>
          <div className="card">
            <div className="card-header">
              <div className="card-header-left">
                <div className="icon-pill"><ChefHat size={20} /></div>
                <span className="card-title">Preferences</span>
              </div>
            </div>
            <div className="card-body">
              <form onSubmit={handleGenerate} className="form-stack">

                <div className="field">
                  <label htmlFor="diet">Dietary Preference</label>
                  <select id="diet" name="diet" className="ctrl"
                    value={preferences.diet} onChange={handleChange}>
                    {DIETS.map(d => <option key={d.value} value={d.value}>{d.label}</option>)}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor="calories">Target Daily Calories</label>
                  <input id="calories" name="calories" type="number" className="ctrl"
                    placeholder="e.g. 2000" min={500} max={5000} step={100}
                    value={preferences.calories} onChange={handleChange} required />
                </div>

                <div className="field">
                  <label htmlFor="budget">Daily Budget ($)</label>
                  <input id="budget" name="budget" type="number" className="ctrl"
                    placeholder="e.g. 50" min={5} step={1}
                    value={preferences.budget} onChange={handleChange} required />
                </div>

                <div className="field">
                  <label htmlFor="exclusions">Allergies / Exclusions</label>
                  <input id="exclusions" name="exclusions" type="text" className="ctrl"
                    placeholder="e.g. shellfish, peanuts"
                    value={preferences.exclusions} onChange={handleChange} />
                </div>

                {error && <div className="error-box">{error}</div>}

                <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '.5rem' }}>
                  {loading
                    ? <><Loader2 size={20} className="spin" /> Generating...</>
                    : <><Sparkles size={20} /> Generate Plan</>}
                </button>

              </form>
            </div>
          </div>
        </aside>

        {/* ── Results ── */}
        <main>

          {/* Empty state */}
          {!result && !loading && (
            <div className="empty-state fade-up">
              <Sparkles size={52} />
              <h3>Ready to plan your day?</h3>
              <p>Fill in your preferences and hit Generate.</p>
            </div>
          )}

          {/* Loading state */}
          {loading && (
            <div className="empty-state fade-up" style={{ opacity: .7 }}>
              <Loader2 size={52} className="spin" />
              <h3>Consulting the culinary AI…</h3>
              <p>Fetching recipes, nutrition &amp; pricing data.</p>
            </div>
          )}

          {/* ── Results ── */}
          {result && !loading && (
            <div className="fade-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.75rem' }}>

              {/* ── Nutrition summary ── */}
              {result.nutrients && (
                <div className="card">
                  <div className="card-header">
                    <span className="card-title">Daily Nutrition Summary</span>
                  </div>
                  <div className="card-body">
                    <div className="nutrition-bar">
                      {[
                        { label: 'Calories', val: Math.round(result.nutrients.calories) },
                        { label: 'Protein', val: `${Math.round(result.nutrients.protein)}g` },
                        { label: 'Fat', val: `${Math.round(result.nutrients.fat)}g` },
                        { label: 'Carbs', val: `${Math.round(result.nutrients.carbohydrates)}g` },
                      ].map(n => (
                        <div className="nut-item" key={n.label}>
                          <div className="nut-val">{n.val}</div>
                          <div className="nut-label">{n.label}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {/* ── Budget Analysis ── */}
              {result.budgetAnalysis && (
                <div className={`card budget-border-${result.budgetAnalysis.status}`}>
                  <div className="card-header">
                    <div className="card-header-left">
                      <div className="icon-pill"><DollarSign size={20} /></div>
                      <span className="card-title">Budget Analysis</span>
                    </div>
                    <span className={`chip ${result.budgetAnalysis.status}`}>
                      {result.budgetAnalysis.status}
                    </span>
                  </div>
                  <div className="card-body">
                    <div className="budget-card">
                      <div>
                        <div className="budget-cost">
                          ${result.budgetAnalysis.estimatedCost}
                          <span style={{ fontSize: '1rem', fontWeight: 400, color: 'var(--muted)' }}>
                            {' '}/ ${result.budgetAnalysis.budget}
                          </span>
                        </div>
                        <div className={`budget-msg ${result.budgetAnalysis.status}`}>
                          {result.budgetAnalysis.message}
                        </div>
                      </div>
                      <DollarSign size={40}
                        style={{
                          color: result.budgetAnalysis.status === 'feasible' ? 'var(--success)'
                            : result.budgetAnalysis.status === 'warning' ? 'var(--warning)' : 'var(--danger)',
                          opacity: .35
                        }} />
                    </div>
                  </div>
                </div>
              )}

              {/* ── Meal Plan ── */}
              <div className="card">
                <div className="card-header">
                  <div className="card-header-left">
                    <div className="icon-pill"><ChefHat size={20} /></div>
                    <span className="card-title">Today's Meal Plan</span>
                  </div>
                </div>
                <div className="card-body">
                  <div className="meal-list">
                    {result.meals.map((meal, i) => (
                      <div className="meal-card" key={i}>
                        {meal.image
                          ? <img src={meal.image} alt={meal.name} className="meal-img" />
                          : <div className="meal-img-placeholder">No image</div>
                        }
                        <div className="meal-body">
                          <div>
                            <div className="meal-top">
                              <span className="meal-type-chip">{meal.type}</span>
                              <button
                                className="btn-icon"
                                title="Swap for another meal"
                                onClick={() => handleRefresh(i, meal.type)}
                                disabled={refreshing === i}
                              >
                                <RefreshCw size={15} className={refreshing === i ? 'spin' : ''} />
                              </button>
                            </div>
                            <div className="meal-name">{meal.name}</div>
                            <div className="meal-meta">
                              <span><Clock size={14} /> {meal.readyInMinutes} min</span>
                              <span><Users size={14} /> {meal.servings} servings</span>
                            </div>
                            {meal.price && meal.price > 0 && (
                              <div className="price-tag">
                                <DollarSign size={13} /> Est. ${meal.price}
                              </div>
                            )}
                          </div>
                          <a href={meal.sourceUrl} target="_blank" rel="noreferrer" className="link-btn">
                            View Recipe <ExternalLink size={13} />
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* ── Grocery List ── */}
              <div className="card">
                <div className="card-header">
                  <div className="card-header-left">
                    <div className="icon-pill success"><CheckCircle2 size={20} /></div>
                    <span className="card-title">Grocery List by Meal</span>
                  </div>
                  <button className="btn-sm success" onClick={exportList}>
                    <Download size={15} /> Export List
                  </button>
                </div>
                <div className="card-body">
                  <div className="grocery-section">
                    {result.groceryList.map((group, i) => (
                      <div className="grocery-group" key={i}>
                        <div className="grocery-group-header">
                          <div className="grocery-group-title">
                            {group.mealType}: {group.recipeName}
                          </div>
                          <div className="grocery-group-sub">Source: {group.sourceName}</div>
                        </div>
                        <div className="grocery-grid">
                          {group.ingredients.map((item, j) => (
                            <div className="grocery-item" key={j}>
                              <CheckCircle2 size={16} className="check-icon" />
                              <div className="grocery-item-text">
                                <span className="grocery-name">{item.name}</span>
                                <span className="grocery-detail">{item.original}</span>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

            </div>
          )}

        </main>
      </div>
    </div>
  );
}
