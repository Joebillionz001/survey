document.addEventListener('DOMContentLoaded', () => {
    const params = new URLSearchParams(window.location.search);
    const message = params.get('message');

    const messageEl = document.getElementById('thank-you-message');

    if (message && messageEl) {
        messageEl.textContent = decodeURIComponent(message);
    }

    const reviewBtn = document.getElementById('review-answers-btn');
    const reviewContainer = document.getElementById('review-container');
    const downloadPdfBtn = document.getElementById('download-pdf-btn');
    const submissionDataString = sessionStorage.getItem('lastSurveySubmission');

    if (submissionDataString && reviewBtn) {
        reviewBtn.style.display = 'inline-block';
        downloadPdfBtn.style.display = 'inline-block';

        reviewBtn.addEventListener('click', () => {
            const submissionData = JSON.parse(submissionDataString);
            let reviewHTML = `<h2>${submissionData.title} - Your Answers</h2><ul class="review-list">`;

            submissionData.answers.forEach(item => {
                reviewHTML += `
                    <li>
                        <strong>${item.question}</strong>
                        <span>${item.answer}</span>
                    </li>
                `;
            });

            reviewHTML += '</ul><button id="print-btn" class="btn btn-primary">Print</button>';
            reviewContainer.innerHTML = reviewHTML;
            reviewContainer.style.display = 'block';

            document.getElementById('print-btn').addEventListener('click', () => {
                window.print();
            });

            // Hide the button after it's clicked to prevent re-rendering
            reviewBtn.style.display = 'none';
        });

        downloadPdfBtn.addEventListener('click', () => {
            const { jsPDF } = window.jspdf;
            const doc = new jsPDF();
            const submissionData = JSON.parse(submissionDataString);

            const margin = 15;
            let y = 20;

            doc.setFontSize(18);
            doc.text(submissionData.title, margin, y);
            y += 15;

            doc.setFontSize(12);
            submissionData.answers.forEach((item, index) => {
                if (y > 270) { // Add a new page if content gets too long
                    doc.addPage();
                    y = 20;
                }

                doc.setFont('helvetica', 'bold');
                const questionLines = doc.splitTextToSize(`${index + 1}. ${item.question}`, 180);
                doc.text(questionLines, margin, y);
                y += (questionLines.length * 5) + 2;

                doc.setFont('helvetica', 'normal');
                const answerLines = doc.splitTextToSize(item.answer, 170);
                doc.text(answerLines, margin + 10, y);
                y += (answerLines.length * 5) + 10;
            });

            doc.save(`${submissionData.title.replace(/ /g, '_')}_answers.pdf`);
        });
    }
});