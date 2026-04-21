import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FaCheckCircle } from 'react-icons/fa';

const PaymentSuccess = () => {
    const { state } = useLocation();
    const booking = state?.booking;
    const eventTitle = state?.eventTitle || booking?.eventId?.title || 'Event';

    const downloadReceipt = () => {
        if (!booking) return;
        const content = [
            'Eventora Payment Receipt',
            '------------------------',
            `Receipt No: ${booking.receiptNumber || 'N/A'}`,
            `Transaction ID: ${booking.transactionId || 'N/A'}`,
            `Event: ${eventTitle}`,
            `Amount: INR ${booking.amount || 0}`,
            `Payment Status: ${booking.paymentStatus || 'paid'}`,
            `Paid At: ${booking.paidAt ? new Date(booking.paidAt).toLocaleString() : new Date().toLocaleString()}`,
            `Booking ID: ${booking._id || 'N/A'}`,
            '------------------------'
        ].join('\n');

        const blob = new Blob([content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${booking.receiptNumber || 'eventora-receipt'}.txt`;
        link.click();
        URL.revokeObjectURL(url);
    };

    return (
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
            <div className="bg-white p-10 rounded-3xl shadow-2xl max-w-md w-full text-center border-t-8 border-green-500 transform transition-all hover:-translate-y-1">
                <FaCheckCircle className="text-green-500 text-7xl mx-auto mb-6 drop-shadow-sm" />
                <h1 className="text-4xl font-black text-gray-900 mb-4">Booking Confirmed!</h1>
                <p className="text-gray-500 mb-8 text-lg">Your ticket has been booked successfully. A confirmation email has been sent to your registered email address.</p>
                {booking && (
                    <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 text-left text-sm mb-6">
                        <p><strong>Event:</strong> {eventTitle}</p>
                        <p><strong>Receipt:</strong> {booking.receiptNumber || 'N/A'}</p>
                        <p><strong>Txn ID:</strong> {booking.transactionId || 'N/A'}</p>
                        <p><strong>Amount:</strong> INR {booking.amount || 0}</p>
                    </div>
                )}
                <div className="space-y-4">
                    {booking && (
                        <button onClick={downloadReceipt} className="block w-full bg-gray-900 hover:bg-black text-white font-bold py-4 px-6 rounded-xl transition shadow-lg hover:shadow-xl">
                            Download Receipt
                        </button>
                    )}
                    <Link to="/dashboard" className="block w-full bg-green-500 hover:bg-green-600 text-white font-bold py-4 px-6 rounded-xl transition shadow-lg hover:shadow-xl">
                        View My Tickets
                    </Link>
                    <Link to="/" className="block w-full bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold py-4 px-6 rounded-xl transition">
                        Discover More Events
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default PaymentSuccess;
