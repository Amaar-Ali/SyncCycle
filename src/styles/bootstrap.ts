// Import Bootstrap CSS
import 'bootstrap/dist/css/bootstrap.min.css';

// Export a function to initialize Bootstrap components that require JavaScript
export const initBootstrap = () => {
  // Dynamically import Bootstrap JS
  import('bootstrap').then((bootstrap) => {
    // Initialize tooltips
    const tooltipTriggerList = document.querySelectorAll('[data-bs-toggle="tooltip"]');
    [...tooltipTriggerList].map(tooltipTriggerEl => new bootstrap.Tooltip(tooltipTriggerEl));
    
    // Initialize popovers
    const popoverTriggerList = document.querySelectorAll('[data-bs-toggle="popover"]');
    [...popoverTriggerList].map(popoverTriggerEl => new bootstrap.Popover(popoverTriggerEl));
    
    // Initialize toasts
    const toastElList = document.querySelectorAll('.toast');
    [...toastElList].map(toastEl => new bootstrap.Toast(toastEl));
    
    // Initialize collapse elements (including accordions)
    const collapseElementList = document.querySelectorAll('.collapse');
    [...collapseElementList].map(collapseEl => new bootstrap.Collapse(collapseEl, { toggle: false }));
    
    console.log('Bootstrap components initialized');
  }).catch(error => {
    console.error('Failed to load Bootstrap JS:', error);
  });
}; 