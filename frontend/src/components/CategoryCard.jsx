import { BookOpen, Home, Laptop, Tent, Wrench, ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';

const categoryIcons = {
  wrench: Wrench,
  monitor: Laptop,
  tent: Tent,
  book: BookOpen,
  home: Home,
};

export default function CategoryCard({ category }) {
  const Icon = categoryIcons[category.icon] || Wrench;
  return (
    <Link
      className={`category-card category-${category.color}`}
      to={`/explore?category=${encodeURIComponent(category.name)}`}
    >
      <span className="category-icon"><Icon size={24} strokeWidth={1.8} /></span>
      <span>{category.name}</span>
      <ArrowUpRight className="category-arrow" size={14} />
    </Link>
  );
}
