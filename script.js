
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const loadingDiv = document.getElementById('loading');
const errorDiv = document.getElementById('error-message');
const resultsDiv = document.getElementById('results');
const reposGrid = document.getElementById('repos-grid');
const loadMoreBtn = document.getElementById('load-more-btn');
const languagePaletteSection = document.getElementById('language-palette-section');
const languageBars = document.getElementById('language-bars');
const languageLegend = document.getElementById('language-legend');

let allRepos = [];
let displayedReposCount = 0;
const REPOS_PER_PAGE = 6;

searchBtn.addEventListener('click', () => {
    const username = searchInput.value.trim();
    if(username) fetchGitHubData(username);
});

searchInput.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') {
        const username = searchInput.value.trim();
        if(username) fetchGitHubData(username);
    }
});

loadMoreBtn.addEventListener('click', () => {
    renderNextRepos();
});

async function fetchGitHubData(username) {
    resultsDiv.classList.add('hidden');
    errorDiv.classList.add('hidden');
    loadingDiv.classList.remove('hidden');
    loadingDiv.classList.add('flex');

    try {
        const userResponse = await fetch(`https://api.github.com/users/${username}`);
        
        if (!userResponse.ok) {
            throw new Error('User not found');
        }
        
        const userData = await userResponse.json();
        const reposResponse = await fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=100`);
        allRepos = await reposResponse.json();
        displayedReposCount = 0;
        populateProfile(userData);
        
        calculateAndRenderLanguages(allRepos);

        reposGrid.innerHTML = '';
        renderNextRepos();

        loadingDiv.classList.add('hidden');
        loadingDiv.classList.remove('flex');
        resultsDiv.classList.remove('hidden');

    } catch (error) {
        loadingDiv.classList.add('hidden');
        loadingDiv.classList.remove('flex');
        errorDiv.classList.remove('hidden');
    }
}

function populateProfile(user) {
    document.getElementById('user-avatar').src = user.avatar_url;
    document.getElementById('user-name').textContent = user.name || user.login;
    
    const handleEl = document.getElementById('user-handle');
    handleEl.textContent = `@${user.login}`;
    handleEl.href = user.html_url;

    document.getElementById('user-bio').textContent = user.bio || "This artist prefers their code to speak for itself. No bio available.";
    
    document.getElementById('user-followers').textContent = formatNumber(user.followers);
    document.getElementById('user-following').textContent = formatNumber(user.following);
    document.getElementById('user-repos-count').textContent = formatNumber(user.public_repos);

    const locationContainer = document.getElementById('user-location-container');
    if (user.location) {
        document.getElementById('user-location').textContent = user.location;
        locationContainer.classList.remove('hidden');
        locationContainer.classList.add('flex');
    } else {
        locationContainer.classList.add('hidden');
        locationContainer.classList.remove('flex');
    }

    const companyContainer = document.getElementById('user-company-container');
    if (user.company) {
        document.getElementById('user-company').textContent = user.company;
        companyContainer.classList.remove('hidden');
        companyContainer.classList.add('flex');
    } else {
        companyContainer.classList.add('hidden');
        companyContainer.classList.remove('flex');
    }

    const joinDate = new Date(user.created_at);
    document.getElementById('user-joined').textContent = joinDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
    const twitterContainer = document.getElementById('user-twitter-container');
    if (user.twitter_username) {
        document.getElementById('user-twitter').textContent = `@${user.twitter_username}`;
        twitterContainer.href = `https://twitter.com/${user.twitter_username}`;
        twitterContainer.classList.remove('hidden');
        twitterContainer.classList.add('flex');
    } else {
        twitterContainer.classList.add('hidden');
        twitterContainer.classList.remove('flex');
    }
    const blogContainer = document.getElementById('user-blog-container');
    if (user.blog) {
        let displayUrl = user.blog.replace(/^https?:\/\//, '').replace(/\/$/, '');
        if(displayUrl.length > 20) displayUrl = displayUrl.substring(0, 20) + '...';
        document.getElementById('user-blog').textContent = displayUrl;
        let linkUrl = user.blog.startsWith('http') ? user.blog : `https://${user.blog}`;
        blogContainer.href = linkUrl;
        blogContainer.classList.remove('hidden');
        blogContainer.classList.add('flex');
    } else {
        blogContainer.classList.add('hidden');
        blogContainer.classList.remove('flex');
    }
}

function calculateAndRenderLanguages(repos) {
    const langCounts = {};
    let totalLangs = 0;

    repos.forEach(repo => {
        if (repo.language) {
            langCounts[repo.language] = (langCounts[repo.language] || 0) + 1;
            totalLangs++;
        }
    });

    if (totalLangs === 0) {
        languagePaletteSection.classList.add('hidden');
        return;
    }

    languagePaletteSection.classList.remove('hidden');

    const sortedLangs = Object.entries(langCounts)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5); // Top 5 languages

    const paletteColors = ['#FF007A', '#00F0FF', '#FFD500', '#B200FF', '#4ADE80'];
    
    let barsHtml = '';
    let legendHtml = '';

    sortedLangs.forEach(([lang, count], index) => {
        const percentage = ((count / totalLangs) * 100).toFixed(1);
        const color = paletteColors[index % paletteColors.length];
        
        barsHtml += `<div style="width: ${percentage}%; background-color: ${color};" class="h-full border-r-2 border-black last:border-r-0 hover:opacity-80 transition-opacity" title="${lang}: ${percentage}%"></div>`;
        
        legendHtml += `
            <div class="flex items-center gap-2 font-semibold">
                <span class="w-4 h-4 rounded-full border-2 border-black art-shadow inline-block" style="background-color: ${color};"></span>
                <span>${lang} <span class="text-gray-500 text-sm">(${percentage}%)</span></span>
            </div>
        `;
    });

    languageBars.innerHTML = barsHtml;
    languageLegend.innerHTML = legendHtml;
}

function renderNextRepos() {
    if (allRepos.length === 0) {
        reposGrid.innerHTML = `<p class="col-span-full text-center font-handwriting text-2xl bg-white p-6 art-border">No public masterpieces found yet.</p>`;
        loadMoreBtn.classList.add('hidden');
        return;
    }

    const nextRepos = allRepos.slice(displayedReposCount, displayedReposCount + REPOS_PER_PAGE);
    
    const colors = ['bg-[#FF007A]', 'bg-[#00F0FF]', 'bg-[#FFD500]', 'bg-[#B200FF]', 'bg-white', 'bg-green-400'];

    nextRepos.forEach((repo, index) => {
        const globalIndex = displayedReposCount + index;
        const rotation = globalIndex % 2 === 0 ? 'rotate-1' : '-rotate-1';
        const borderColor = colors[globalIndex % colors.length];
        
        let langDot = '';
        if(repo.language) {
             langDot = `<span class="w-3 h-3 rounded-full bg-black inline-block mr-2 border-2 border-white"></span>${repo.language}`;
        }

        const repoCard = `
            <a href="${repo.html_url}" target="_blank" class="block bg-white art-border art-shadow p-6 relative group transform ${rotation} hover:z-10 transition-all opacity-0 translate-y-4" style="animation: fadeInUp 0.5s forwards ease-out ${index * 0.1}s">
                <div class="absolute top-0 left-0 w-full h-2 ${borderColor} border-b-4 border-black border-t-0 border-l-0 border-r-0 rounded-t-[10px]"></div>
                
                <h4 class="text-2xl font-bold mb-2 group-hover:text-[#FF007A] transition-colors truncate pr-8" title="${repo.name}">
                    ${repo.name}
                </h4>
                
                <p class="text-gray-600 mb-4 line-clamp-2 min-h-[3rem]">
                    ${repo.description || "An untitled expression of code."}
                </p>
                
                <div class="flex items-center justify-between text-sm font-semibold border-t-2 border-dashed border-gray-300 pt-3 mt-auto">
                    <div class="flex items-center">
                        ${langDot}
                    </div>
                    <div class="flex items-center gap-3">
                        <span class="flex items-center gap-1 hover:text-[#FFD500] transition-colors" title="Stars">
                            <i class="fa-solid fa-star"></i> ${repo.stargazers_count}
                        </span>
                        <span class="flex items-center gap-1 hover:text-blue-400 transition-colors" title="Forks">
                            <i class="fa-solid fa-code-fork"></i> ${repo.forks_count}
                        </span>
                    </div>
                </div>

                <!-- Hover decorative brush stroke -->
                <div class="absolute -bottom-2 -right-2 text-3xl opacity-0 group-hover:opacity-100 transition-opacity transform group-hover:rotate-12 duration-300">
                    🎨
                </div>
            </a>
        `;
        reposGrid.insertAdjacentHTML('beforeend', repoCard);
    });

    displayedReposCount += nextRepos.length;

    if (displayedReposCount >= allRepos.length) {
        loadMoreBtn.classList.add('hidden');
    } else {
        loadMoreBtn.classList.remove('hidden');
    }
}

function formatNumber(num) {
    if (num >= 1000000) {
        return (num / 1000000).toFixed(1) + 'M';
    }
    if (num >= 1000) {
        return (num / 1000).toFixed(1) + 'k';
    }
    return num;
}
console.log("%c🎨 Welcome to GitCanvas! 🎨", "color: #FF007A; font-size: 20px; font-weight: bold; border: 2px solid black; padding: 10px; border-radius: 10px; background: #FFD500;");
