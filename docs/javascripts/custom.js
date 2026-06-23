// Custom JavaScript for AI-SOC Documentation

// Make logo link to the project repository
document.addEventListener('DOMContentLoaded', function() {
  const logoLink = document.querySelector('.md-header__button.md-logo');
  if (logoLink) {
    logoLink.setAttribute('href', 'https://github.com/krishkuchroo/Sentriq');
    logoLink.setAttribute('target', '_blank');
    logoLink.setAttribute('rel', 'noopener noreferrer');
  }
});
