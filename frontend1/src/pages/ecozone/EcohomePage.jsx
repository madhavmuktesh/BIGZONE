import React, { useState, useEffect } from 'react';
import Dashboard from '../../components/Dashboard';
import ProductGrid from '../../components/ProductGrid';
import { fetchEcoProductsAPI } from '../../services/api.js';
import '../../styles/Homepage.css';

const EcohomePage = () => {
  const [allProducts, setAllProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchProducts();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await fetchEcoProductsAPI();
      if (data.success) {
        setAllProducts(data.products);
      } else {
        setError(data.message || 'Failed to fetch products');
      }
    } catch (err) {
      console.error('Error fetching products:', err);
      setError('Failed to connect to server');
    } finally {
      setLoading(false);
    }
  };

  const featuredProducts = allProducts.slice(0, 10);
  const averageScore = allProducts.length
    ? Math.round(allProducts.reduce((sum, p) => sum + (p.ecoScore || 0), 0) / allProducts.length)
    : 0;
  const totalCo2 = allProducts.reduce((sum, p) => sum + (p.co2SavedKg || 0), 0);
  const categoryCount = new Set(allProducts.map((p) => p.category)).size;
  const beautyProducts = allProducts.filter(p => p.category === 'Beauty').slice(0, 6);
  const homeProducts = allProducts.filter(p => p.category === 'Home & Kitchen').slice(0, 6);
  const electronicsProducts = allProducts.filter(p => p.category === 'Electronics').slice(0, 6);

  return (
    <main className="container app-container">
      <Dashboard />

      <ProductGrid
        products={featuredProducts}
        loading={loading}
        error={error}
        title="Featured Eco-Friendly Products"
        maxDisplay={10}
        showViewAll={true}
      />

      {!loading && !error && allProducts.length > 0 && (
        <>
          {beautyProducts.length > 0 && (
            <ProductGrid
              products={beautyProducts}
              title="Eco Beauty and Personal Care"
              maxDisplay={6}
              showViewAll={true}
            />
          )}

          {homeProducts.length > 0 && (
            <ProductGrid
              products={homeProducts}
              title="Sustainable Home Essentials"
              maxDisplay={6}
              showViewAll={true}
            />
          )}

          {electronicsProducts.length > 0 && (
            <ProductGrid
              products={electronicsProducts}
              title="Green Technology"
              maxDisplay={6}
              showViewAll={true}
            />
          )}
        </>
      )}

      <section className="eco-highlights">
        <h2 className="section-title">Why Choose Eco-Friendly?</h2>
        <div className="eco-benefits">
          <div className="benefit-card">
            <div className="benefit-icon">🌱</div>
            <h3>Sustainable Materials</h3>
            <p>Products made from renewable and biodegradable materials that protect our planet</p>
          </div>
          <div className="benefit-card">
            <div className="benefit-icon">♻️</div>
            <h3>Less Waste</h3>
            <p>Reusable and recyclable alternatives that replace single-use items</p>
          </div>
          <div className="benefit-card">
            <div className="benefit-icon">📊</div>
            <h3>Transparent Scoring</h3>
            <p>Every product gets an eco score and CO₂ estimate so you can compare before you buy</p>
          </div>
        </div>
      </section>

      {allProducts.length > 0 && (
        <section className="sustainability-stats">
          <h2 className="section-title">ECOZONE at a Glance</h2>
          <div className="stats-grid">
            <div className="stat-item">
              <div className="stat-number">{allProducts.length}</div>
              <div className="stat-label">Eco-Rated Products</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{averageScore}</div>
              <div className="stat-label">Average Eco Score</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{totalCo2.toFixed(0)} kg</div>
              <div className="stat-label">CO₂ Savings Potential</div>
            </div>
            <div className="stat-item">
              <div className="stat-number">{categoryCount}</div>
              <div className="stat-label">Categories</div>
            </div>
          </div>
        </section>
      )}
    </main>
  );
};

export default EcohomePage;