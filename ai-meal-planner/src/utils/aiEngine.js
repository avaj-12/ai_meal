export const generateMealPlan = async (preferences) => {
  // Simulate AI processing time
  await new Promise(resolve => setTimeout(resolve, 2500));

  const { diet, budget, allergies } = preferences;
  const budgetNum = parseFloat(budget) || 50;

  // Mock AI Logic based on inputs
  const plans = {
    vegetarian: {
      breakfast: { name: "Avocado Toast with Poached Egg", desc: "Whole grain bread, mashed avocado, red pepper flakes, and a perfectly poached egg." },
      lunch: { name: "Quinoa Buddha Bowl", desc: "Quinoa, roasted sweet potatoes, chickpeas, kale, and tahini dressing." },
      dinner: { name: "Mushroom Risotto", desc: "Creamy arborio rice with assorted wild mushrooms and parmesan." }
    },
    vegan: {
      breakfast: { name: "Chia Seed Pudding", desc: "Almond milk chia pudding topped with fresh berries and maple syrup." },
      lunch: { name: "Lentil Soup with Crusty Bread", desc: "Hearty lentil soup packed with carrots, celery, and herbs." },
      dinner: { name: "Tofu Stir-fry", desc: "Crispy tofu blocks with broccoli, bell peppers, and a savory soy-ginger sauce." }
    },
    keto: {
      breakfast: { name: "Bacon & Cheese Omelette", desc: "Three-egg omelette stuffed with crispy bacon and cheddar cheese." },
      lunch: { name: "Chicken Avocado Salad", desc: "Grilled chicken breast, sliced avocado, mixed greens, and olive oil dressing." },
      dinner: { name: "Garlic Butter Steak & Asparagus", desc: "Pan-seared ribeye steak basted in garlic butter with roasted asparagus." }
    },
    standard: {
      breakfast: { name: "Oatmeal with Fruits", desc: "Rolled oats cooked with milk, topped with bananas and honey." },
      lunch: { name: "Turkey Club Sandwich", desc: "Sliced turkey, bacon, lettuce, tomato, and mayo on toasted sourdough." },
      dinner: { name: "Baked Salmon with Veggies", desc: "Lemon-herb baked salmon filet served with roasted zucchini and carrots." }
    }
  };

  const selectedPlan = plans[diet] || plans.standard;

  // Grocery List logic
  let groceries = [
    "Eggs", "Bread", "Milk", "Coffee", "Onions", "Garlic", "Olive Oil"
  ];
  
  if (diet === "vegetarian") groceries.push("Avocado", "Quinoa", "Chickpeas", "Mushrooms");
  if (diet === "vegan") groceries.push("Chia Seeds", "Almond Milk", "Lentils", "Tofu", "Broccoli");
  if (diet === "keto") groceries.push("Bacon", "Cheese", "Chicken", "Avocado", "Steak", "Asparagus");
  if (diet === "standard") groceries.push("Oats", "Bananas", "Turkey", "Salmon", "Zucchini");

  // Substitutions based on allergies
  let substitutions = [];
  if (allergies.toLowerCase().includes("dairy")) {
    substitutions.push({ original: "Milk", new: "Oat Milk", reason: "Dairy allergy" });
    substitutions.push({ original: "Cheese", new: "Nutritional Yeast", reason: "Dairy allergy" });
    substitutions.push({ original: "Butter", new: "Olive Oil", reason: "Dairy allergy" });
  }
  if (allergies.toLowerCase().includes("gluten")) {
    substitutions.push({ original: "Bread", new: "Gluten-Free Bread", reason: "Gluten allergy" });
    substitutions.push({ original: "Oats", new: "Certified GF Oats", reason: "Gluten allergy" });
  }

  // Budget logic
  // Calculate a mock estimated cost
  let estimatedCost = 35 + (Math.random() * 20); // Random between 35 and 55
  if (diet === "keto") estimatedCost += 15; // Keto is pricier
  if (diet === "vegan") estimatedCost += 5;

  let feasibilityStatus = "feasible";
  let message = "Your budget easily covers this meal plan.";

  if (estimatedCost > budgetNum) {
    feasibilityStatus = "over";
    message = `This plan is approximately $${(estimatedCost - budgetNum).toFixed(2)} over budget.`;
    // Add budget substitutions
    substitutions.push({ original: diet === "keto" ? "Steak" : "Salmon", new: "Chicken Thighs", reason: "Cost savings" });
  } else if (estimatedCost > budgetNum * 0.8) {
    feasibilityStatus = "warning";
    message = "You are close to your budget limit, but it works!";
  }

  return {
    mealPlan: selectedPlan,
    groceryList: groceries,
    substitutions: substitutions,
    budgetAnalysis: {
      estimatedCost: estimatedCost.toFixed(2),
      budget: budgetNum.toFixed(2),
      status: feasibilityStatus,
      message: message
    }
  };
};
