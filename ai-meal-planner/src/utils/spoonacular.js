export const fetchMealPlan = async (preferences, apiKey) => {
  const { diet, calories, exclusions } = preferences;
  
  // 1. Generate Daily Meal Plan
  let url = `https://api.spoonacular.com/mealplanner/generate?timeFrame=day&apiKey=${apiKey}`;
  if (diet && diet !== 'standard') url += `&diet=${diet}`;
  if (calories) url += `&targetCalories=${calories}`;
  if (exclusions) url += `&exclude=${exclusions}`;

  const planResponse = await fetch(url);
  if (!planResponse.ok) {
    const errorData = await planResponse.json();
    throw new Error(errorData.message || "Failed to fetch meal plan from Spoonacular.");
  }
  
  const planData = await planResponse.json();
  const mealIds = planData.meals.map(meal => meal.id).join(',');

  // 2. Fetch full recipe information in bulk to get ingredients and nutrition
  const infoUrl = `https://api.spoonacular.com/recipes/informationBulk?ids=${mealIds}&includeNutrition=true&apiKey=${apiKey}`;
  const infoResponse = await fetch(infoUrl);
  
  if (!infoResponse.ok) {
    throw new Error("Failed to fetch recipe details.");
  }

  const recipes = await infoResponse.json();

  // 3. Construct response object
  let totalCost = 0;
  const meals = recipes.map((recipe, index) => {
    const mealType = index === 0 ? 'breakfast' : index === 1 ? 'lunch' : 'dinner';
    const mealPrice = (recipe.pricePerServing * recipe.servings) / 100;
    totalCost += mealPrice;
    return {
      type: mealType,
      id: recipe.id,
      name: recipe.title,
      readyInMinutes: recipe.readyInMinutes,
      servings: recipe.servings,
      image: recipe.image,
      sourceUrl: recipe.sourceUrl,
      sourceName: recipe.sourceName || "Original Recipe",
      price: mealPrice.toFixed(2),
      nutrition: {
        calories: recipe.nutrition?.nutrients.find(n => n.name === 'Calories')?.amount || 0,
        protein: recipe.nutrition?.nutrients.find(n => n.name === 'Protein')?.amount || 0,
        fat: recipe.nutrition?.nutrients.find(n => n.name === 'Fat')?.amount || 0,
        carbs: recipe.nutrition?.nutrients.find(n => n.name === 'Carbohydrates')?.amount || 0,
      },
      ingredients: recipe.extendedIngredients.map(ing => ({
        id: ing.id,
        name: ing.name,
        amount: ing.amount,
        unit: ing.unit,
        original: ing.original
      }))
    };
  });

  // 4. Generate Grocery List grouped by recipe
  const groceryList = meals.map(meal => ({
    mealType: meal.type,
    recipeName: meal.name,
    sourceName: meal.sourceName || "Original Recipe",
    ingredients: meal.ingredients.map(ing => ({
      name: ing.name,
      original: ing.original
    }))
  }));

  // 5. Budget logic
  const budgetNum = parseFloat(preferences.budget) || 50;
  let feasibilityStatus = "feasible";
  let message = "Your budget covers this meal plan.";

  if (totalCost > budgetNum) {
    feasibilityStatus = "over";
    message = `This plan is approximately $${(totalCost - budgetNum).toFixed(2)} over budget.`;
  } else if (totalCost > budgetNum * 0.8) {
    feasibilityStatus = "warning";
    message = "You are close to your budget limit.";
  }

  return {
    meals,
    nutrients: planData.nutrients,
    groceryList,
    budgetAnalysis: {
      estimatedCost: totalCost.toFixed(2),
      budget: budgetNum.toFixed(2),
      status: feasibilityStatus,
      message: message
    }
  };
};

export const fetchAlternativeMeal = async (type, preferences, apiKey) => {
  const { diet, exclusions } = preferences;
  let tags = [type];
  if (diet && diet !== 'standard') tags.push(diet);
  
  let url = `https://api.spoonacular.com/recipes/random?number=1&tags=${tags.join(',')}&apiKey=${apiKey}`;
  
  // Spoonacular doesn't perfectly support 'exclude' on random endpoint natively, but we try our best.
  
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Failed to fetch alternative meal.");
  }
  
  const data = await response.json();
  const recipe = data.recipes[0];
  
  const mealPrice = (recipe.pricePerServing * recipe.servings) / 100;
  return {
    type,
    id: recipe.id,
    name: recipe.title,
    readyInMinutes: recipe.readyInMinutes,
    servings: recipe.servings,
    image: recipe.image,
    sourceUrl: recipe.sourceUrl,
    sourceName: recipe.sourceName || "Original Recipe",
    price: mealPrice.toFixed(2),
    nutrition: null, // Random endpoint might not have full nutrition without extra param
    ingredients: recipe.extendedIngredients.map(ing => ({
      id: ing.id,
      name: ing.name,
      amount: ing.amount,
      unit: ing.unit,
      original: ing.original
    }))
  };
};
